export default class DonutChart {
    width; height; margin;
    svg; chart; tooltip; legendGroup;
    data; colorScale;pieGenerator;arcGenerator;

    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;
        
        // Color palette
        this.lightColors = {
            coal_co2: "#7986CB",       
            oil_co2: "#4DB6AC",         
            gas_co2: "#81C784",     
            cement_co2: "#FFB74D",     
            flaring_co2: "#FF8A65",    
            land_use_change_co2: "#BA68C8" 
        };

        // Source labels
        this.sourceLabels = {
            coal_co2: "Coal",
            oil_co2: "Oil",
            gas_co2: "Natural Gas",
            cement_co2: "Cement Production",
            flaring_co2: "Gas Flaring",
            land_use_change_co2: "Land Use Changes"
        };

        // Create SVG
        this.svg = d3.select(container).append("svg")
            .attr("width", this.width)
            .attr("height", this.height)
            .append("g")
            .attr("transform", `translate(${this.width / 2},${this.height / 2})`);

        // Tooltip
        this.tooltip = d3.select(container).append("div")
            .attr("class", "tooltip")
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

        // Legend group
        this.legendGroup = d3.select(container).append("div")
        .style("display", "flex")
        .style("flex-direction", "column")  
        .style("align-items", "flex-start") 
        .style("justify-content", "center") 
        .style("gap", "10px")  
        .style("margin-top", "10px");


        // Axis labels
        this.xLabel = d3.select(container).append("div")
            .style("text-align", "center")
            .style("font-size", "14px")
            .style("color", "#666")
            .style("margin-top", "10px");

        this.yLabel = d3.select(container).append("div")
            .style("text-align", "center")
            .style("font-size", "14px")
            .style("color", "#666")
            .style("margin-top", "5px");
    }

    render(data) {
        // Clear previous chart
        this.svg.selectAll("*").remove();
        this.legendGroup.selectAll("*").remove();
    
        // Prepare data for the current year
        const currentYearData = { ...data[data.length - 1] };
        delete currentYearData.year;
    
        // Prepare data for pie chart with specific CO2 sources
        const pieData = [
            { name: "Cement", key: "cement_co2", value: currentYearData.cement_co2 },
            { name: "Coal", key: "coal_co2", value: currentYearData.coal_co2 },
            { name: "Flaring", key: "flaring_co2", value: currentYearData.flaring_co2 },
            { name: "Gas", key: "gas_co2", value: currentYearData.gas_co2 },
            { name: "Oil", key: "oil_co2", value: currentYearData.oil_co2 },
            { name: "Land Use Changes", key: "land_use_change_co2", value: currentYearData.land_use_change_co2 },
            { name: "Other Industry", key: "other_industry_co2", value: currentYearData.other_industry_co2 }
        ].filter(item => item.value > 0); // Remove sources with zero value
    
        // Create color scale
        this.colorScale = d3.scaleOrdinal()
            .domain(pieData.map(d => d.key))
            .range(pieData.map(d => this.lightColors[d.key] || "#B0BEC5"));
    
        // Pie and arc generators
        const pie = d3.pie()
            .value(d => d.value)
            .sort(null);
    
        const arcGenerator = d3.arc()
            .innerRadius(this.width / 6)
            .outerRadius(this.width / 4);
    
        const arcs = pie(pieData);
        const total = d3.sum(arcs, d => d.value);


        // Render pie slices
        this.svg.selectAll("path")
            .data(arcs)
            .enter()
            .append("path")
            .attr("d", arcGenerator)
            .attr("fill", d => this.colorScale(d.data.key))
            .attr("stroke", "white")
            .style("stroke-width", "2px")
            .on("mouseover", (event, d) => {
                // Highlight slice
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr("d", d3.arc()
                        .innerRadius(this.width / 6)
                        .outerRadius(this.width / 4 * 1.1)
                    );

                // Show tooltip
                this.tooltip
                    .style("visibility", "visible")
                    .html(`
                        <div style="font-weight: bold; margin-bottom: 5px;">${d.data.name}</div>
                        <div>Value: ${d.value.toFixed(1)} million tonnes</div>
                        <div>Percentage: ${(d.value / total * 100).toFixed(1)}%</div>
                    `)
                    .style("left", `${event.pageX + 10}px`)
                    .style("top", `${event.pageY - 10}px`);
            })
            .on("mouseout", (event, d) => {
                // Reset slice
                d3.select(event.currentTarget)
                    .transition()
                    .duration(200)
                    .attr("d", arcGenerator);

                // Hide tooltip
                this.tooltip.style("visibility", "hidden");
            });

        // Add percentage labels
        this.svg.selectAll("text")
            .data(arcs)
            .enter()
            .append("text")
            .attr("transform", d => `translate(${arcGenerator.centroid(d)})`)
            .attr("text-anchor", "middle")
            .style("font-size", "12px")
            .style("fill", "black")
            .style("font-weight", "bold")
            .text(d => `${(d.value / total * 100).toFixed(1)}%`);

        // Render legend
        this.legendGroup.selectAll("div")
            .data(arcs)
            .enter()
            .append("div")
            .style("display", "flex")
            .style("align-items", "center")
            .style("gap", "5px")
            .style("margin", "5px") // Add some margin
            .html(d => `
                <div style="width: 15px; height: 15px; background-color: ${this.colorScale(d.data.key)}; border-radius: 2px;"></div>
                <span>${d.data.name}</span>
            `);

        return this;
    }

}