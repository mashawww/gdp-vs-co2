export default class StackedAreaChart {
    width; height; margin;
    svg; chart; areaPaths; axisX; axisY; labelX; labelY;
    scaleX; scaleY; colorScale;
    data; stack;

    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;
        
        const chartHeight = this.height - this.margin.top - this.margin.bottom;
        
        this.svg = d3.select(container).append("svg")
            .classed("stacked-area-chart", true)
            .attr("width", this.width + 200) 
            .attr("height", this.height);

        // Add a background rectangle 
       // this.svg.append("rect")
         //   .attr("width", this.width + 200)
           // .attr("height", this.height)
            //.attr("fill", "#f8f9fa")
            //.attr("rx", 8)
            //.attr("ry", 8);

        this.chart = this.svg.append("g")
            .attr("transform", `translate(${this.margin.left},${this.margin.top})`);

        // grid lines behind chart
        this.gridY = this.chart.append("g")
            .attr("class", "grid");

        this.areaPaths = this.chart.append("g");

        // X-axis positioned at the bottom of the chart
        this.axisX = this.svg.append("g")
            .attr("transform", `translate(${this.margin.left},${this.height - this.margin.bottom})`);

        this.axisY = this.svg.append("g")
            .attr("transform", `translate(${this.margin.left},${this.margin.top})`);

        this.labelX = this.svg.append("text")
            .classed("legend", true)
            .attr("transform", `translate(${this.width / 2},${this.height})`)
            .style("text-anchor", "middle")
            .attr("dy", -5);
        // Y-axis label rotation
        this.labelY = this.svg.append("text")
            .classed("legend", true)
            .attr("transform", `translate(${this.margin.left - 70},${this.margin.top + chartHeight / 2}) rotate(-90)`) 
            .style("text-anchor", "middle")
            .attr("dy", "0em"); 
       
            // Tooltip
        this.stackedtooltip = d3.select(container).append("div")
            .attr("class", "areatooltip")
            .style("position", "absolute")
            .style("visibility", "hidden")
            .style("background-color", "rgba(255, 255, 255, 0.95)")
            .style("color", "#333")
            .style("padding", "10px")
            .style("border-radius", "4px")
            .style("box-shadow", "0 2px 10px rgba(0, 0, 0, 0.1)")
            .style("border", "1px solid #ddd")
            .style("pointer-events", "none") 
            .style("z-index", "1000");

        this.mouseArea = this.chart.append("rect")
            .attr("class", "mouse-area")
            .style("fill", "none")
            .style("pointer-events", "all");

        this.verticalLine = this.chart.append("line")
            .attr("class", "vertical-line")
            .style("stroke", "#aaa")
            .style("stroke-width", "1px")
            .style("stroke-dasharray", "3,3")
            .style("opacity", 0);

        this.legendGroup = this.svg.append("g")
            .attr("class", "legend-group")
            .attr("transform", `translate(${this.width + 20}, ${this.margin.top})`);
    }
    

    #updateScales() {
        let chartWidth = this.width - this.margin.left - this.margin.right,
            chartHeight = this.height - this.margin.top - this.margin.bottom;

        let domainX = d3.extent(this.data, d => d.year);
        
        //change color later
        const lightColors = {
            coal_co2: "#7986CB",       // Light indigo
            oil_co2: "#4DB6AC",         // Light teal
            gas_co2: "#81C784",         // Light green
            cement_co2: "#FFB74D",      // Light orange
            flaring_co2: "#FF8A65",     // Light deep orange
            land_use_change_co2: "#BA68C8", // Light purple
            other_industry_co2: "#90A4AE"
        };
        
        let keys = ["coal_co2", "oil_co2", "gas_co2", "cement_co2", "flaring_co2", "land_use_change_co2","other_industry_co2"];

        this.stack = d3.stack()
            .keys(keys)
            .order(d3.stackOrderNone)
            .offset(d3.stackOffsetNone);
            
        let stackedData = this.stack(this.data);

        let domainY = [0, d3.max(stackedData[stackedData.length - 1], d => d[1]) * 1.05]; // Adding 5% padding
        
        this.scaleX = d3.scaleTime()
            .domain(domainX)    
            .range([0, chartWidth]);
        
        this.scaleY = d3.scaleLinear()
            .domain(domainY)
            .range([chartHeight, 0])
            .nice();
        
        
        this.colorScale = d3.scaleOrdinal()
            .domain(keys)
            .range(keys.map(key => lightColors[key] || "#B0BEC5"));
    }
    
    #updateAxes() {
        let chartWidth = this.width - this.margin.left - this.margin.right,
            chartHeight = this.height - this.margin.top - this.margin.bottom;
            
        // horizontal grid lines
        this.gridY
            .call(d3.axisLeft(this.scaleY)
                .tickSize(-chartWidth)
                .tickFormat("")
            )
            .call(g => g.select(".domain").remove())
            .call(g => g.selectAll(".tick line")
                .attr("stroke", "#e0e0e0")
                .attr("stroke-opacity", 0.7)
            );
            
        let axisGenX = d3.axisBottom(this.scaleX)
            .ticks(10) 
            .tickFormat(d3.timeFormat("%Y"));
    
        this.axisX.call(axisGenX)
            .selectAll("text")
            .attr("transform", "rotate(-45)")
            .style("text-anchor", "end")
            .style("font-size", "11px");
    
        let axisGenY = d3.axisLeft(this.scaleY)
            .ticks(8)
            .tickFormat(d => {
                // Formatting numbers on axis
                return d >= 1000 ? d3.format(".1f")(d/1000) + "k" : d3.format(".1f")(d);
            });
            
        this.axisY.call(axisGenY)
            .selectAll("text")
            .style("font-size", "11px");
    }
    
    
    #updateAreas() {
        
        let area = d3.area()
            .x(d => this.scaleX(d.data.year))
            .y0(d => this.scaleY(d[0]))
            .y1(d => this.scaleY(d[1]))
            .curve(d3.curveCatmullRom.alpha(0.5)); // curving

        let stackedData = this.stack(this.data);
        
        console.log("Stacked Data:", stackedData);

        //transition for smooth updates
        let layers = this.areaPaths.selectAll(".layer")
            .data(stackedData);
        
        layers.exit()
            .transition()
            .duration(500)
            .attr("opacity", 0)
            .remove();
        
        const enterLayers = layers.enter()
            .append("path")
            .attr("class", "layer")
            .attr("opacity", 0);
            
        enterLayers.merge(layers)
            .transition()
            .duration(1000)
            .attr("d", area)
            .attr("fill", d => this.colorScale(d.key))
            .attr("opacity", 0.8)
            .attr("stroke", d => d3.color(this.colorScale(d.key)).darker(0.5))
            .attr("stroke-width", 1); 
            
        //  hovering
        this.areaPaths.selectAll(".layer")
            .on("mouseover", function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.95)
                    .attr("stroke-width", 2);
            })
            .on("mouseout", function() {
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.8)
                    .attr("stroke-width", 1);
            });
    }

    #renderLegend() {
        const legendItemHeight = 24; // space between items
        const keys = this.colorScale.domain();
        
        //  descriptions for the legend
        const legendLabels = {
            coal_co2: "Coal",
            oil_co2: "Oil",
            gas_co2: "Natural Gas",
            cement_co2: "Cement Production",
            flaring_co2: "Gas Flaring",
            land_use_change_co2: "Land Use Changes",
             other_industry_co2: "Other Industrial Processes"
        };
    
        const legendItems = this.legendGroup.selectAll(".legend-item")
            .data(keys);
    
        legendItems.exit().remove();
    
        // legend title
        this.legendGroup.selectAll(".legend-title").remove();
        this.legendGroup.append("text")
            .attr("class", "legend-title")
            .attr("y", -10)
            .attr("font-weight", "bold")
            .attr("fill", "#555")
            .text("CO₂ Sources");
    
        const enterItems = legendItems.enter()
            .append("g")
            .attr("class", "legend-item")
            .attr("transform", (d, i) => `translate(0, ${i * legendItemHeight})`);
    
        enterItems.append("rect")
            .attr("width", 16)
            .attr("height", 16)
            .attr("rx", 2) 
            .attr("fill", d => this.colorScale(d))
            .attr("opacity", 0.9)
            .attr("stroke", d => d3.color(this.colorScale(d)).darker(0.5))
            .attr("stroke-width", 1);
    
        enterItems.append("text")
            .attr("x", 24)
            .attr("y", 12)
            .attr("fill", "#555")
            .text(d => legendLabels[d] || d.replace('_co2', '').replace(/_/g, ' ')) 
            .style("font-size", "12px");
    
        legendItems.merge(enterItems)
            .attr("transform", (d, i) => `translate(0, ${i * legendItemHeight})`);
            
        // interaction to legend items
        this.legendGroup.selectAll(".legend-item")
            .style("cursor", "pointer")
            .on("mouseover", (event, d) => {
                // highlighting the selected legend
                this.areaPaths.selectAll(".layer")
                    .transition()
                    .duration(200)
                    .attr("opacity", data => data.key === d ? 0.95 : 0.3)
                    .attr("stroke-width", data => data.key === d ? 2 : 0.5);
                    
                d3.select(event.currentTarget).select("text")
                    .transition()
                    .duration(200)
                    .style("font-weight", "bold");
            })
            .on("mouseout", (event, d) => {
                // Reset all layers
                this.areaPaths.selectAll(".layer")
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.8)
                    .attr("stroke-width", 1);
                    
                d3.select(event.currentTarget).select("text")
                    .transition()
                    .duration(200)
                    .style("font-weight", "normal");
            });
    }
    
    #setupInteractivity() {
        const chartWidth = this.width - this.margin.left - this.margin.right;
        const chartHeight = this.height - this.margin.top - this.margin.bottom;
        
        this.mouseArea
            .attr("width", chartWidth)
            .attr("height", chartHeight);
        
        const bisect = d3.bisector(d => d.year).left;
        
        this.mouseArea
            .on("mouseover", () => {
                this.stackedtooltip.style("visibility", "visible");
                this.verticalLine.style("opacity", 1);
            })
            .on("mouseout", () => {
                this.stackedtooltip.style("visibility", "hidden");
                this.verticalLine.style("opacity", 0);
            })
            .on("mousemove", (event) => {
                const [mouseX, mouseY] = d3.pointer(event);
                
                const x0 = this.scaleX.invert(mouseX);
                
                const i = bisect(this.data, x0, 1);
                const d0 = this.data[i - 1];
                const d1 = this.data[i];
                
                if (!d1) {
                    this.#updateareaTooltip(d0, event);
                    return;
                }
                
                const d = x0 - d0.year > d1.year - x0 ? d1 : d0;
                
                this.#updateareaTooltip(d, event);
                
                this.verticalLine
                    .attr("x1", this.scaleX(d.year))
                    .attr("y1", 0)
                    .attr("x2", this.scaleX(d.year))
                    .attr("y2", chartHeight);
            });
    }
    
    #updateareaTooltip(data, event) {
        const keys = this.colorScale.domain();
        const formatDate = d3.timeFormat("%Y");
        const formatValue = d3.format(",.2f");
        
        // source descriptions for tooltip
        const sourceLabels = {
            coal_co2: "Coal",
            oil_co2: "Oil",
            gas_co2: "Natural Gas",
            cement_co2: "Cement Production",
            flaring_co2: "Gas Flaring",
            land_use_change_co2: "Land Use Changes",
            other_industry_co2: "Other Industrial Processes"
        };
        
        const total = keys.reduce((sum, key) => sum + data[key], 0);
        
        let tooltipContent = `<div style="font-weight: bold; margin-bottom: 8px; font-size: 14px; color: #444;">Year: ${formatDate(data.year)}</div>`;
        tooltipContent += `<table style="border-collapse: collapse; width: 100%;">`;
        
        // Sorting emission sources from highest to lowest
        const sortedKeys = [...keys].sort((a, b) => data[b] - data[a]);
        
        sortedKeys.forEach(key => {
            const sourceName = sourceLabels[key] || key.replace('_co2', '').replace(/_/g, ' ');
            const value = data[key];
            const percentage = (value / total * 100).toFixed(1);
            
            tooltipContent += `
                <tr>
                    <td style="padding: 4px; text-align: left; color: #555;">
                        <span style="display: inline-block; width: 12px; height: 12px; background-color: ${this.colorScale(key)}; margin-right: 5px; border-radius: 2px; border: 1px solid ${d3.color(this.colorScale(key)).darker(0.5)};"></span>
                        ${sourceName}:
                    </td>
                    <td style="padding: 4px; text-align: right; font-family: monospace; color: #555;">${formatValue(value)}</td>
                    <td style="padding: 4px; text-align: right; width: 60px; color: #555;">(${percentage}%)</td>
                </tr>
            `;
        });
        
        tooltipContent += `
            <tr style="border-top: 1px solid #ccc; font-weight: bold; font-size: 13px;">
                <td style="padding: 5px 4px; text-align: left; color: #444;">TOTAL:</td>
                <td style="padding: 5px 4px; text-align: right; font-family: monospace; color: #444;">${formatValue(total)}</td>
                <td style="padding: 5px 4px; text-align: right; color: #444;">(100%)</td>
            </tr>
        `;
        
        tooltipContent += `</table>`;
        
        this.stackedtooltip
            .html(tooltipContent)
            .style("left", `${event.pageX + 15}px`)
            .style("top", `${event.pageY - 20}px`);
    }

    render(dataset) {
        this.data = dataset;
        
        this.data.forEach(d => {
            if (!(d.year instanceof Date)) {
                d.year = new Date(d.year);
            }
        });
        
        this.#updateScales();
        this.#updateAreas();
        this.#updateAxes();
        this.#renderLegend();
        this.#setupInteractivity();

        // chart title 
        this.svg.selectAll(".chart-title").remove();
        this.svg.append("text")
            .attr("class", "chart-title")
            .attr("x", this.margin.left + (this.width - this.margin.left - this.margin.right) / 2)
            .attr("y", 20)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .attr("font-weight", "bold")
            .attr("fill", "#5c6bc0") 
            .text("Global CO₂ Emissions by Source");

        return this;
    }

    setLabels(labelX = "Year", labelY = "CO₂ Emissions (million tonnes)") {
        this.labelX.text(labelX);
        this.labelY.text(labelY);
        return this;
    }
}