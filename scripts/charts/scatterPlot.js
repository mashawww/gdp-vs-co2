export default class Scatterplot {
    // Attributes
    width; height; margin; // size 
    svg; chart; axisX; axisY; labelX; labelY; title; // selections 
    scaleX; scaleY; // scales (removed scaleY2 since we'll use a unified scale)
    data; // internal data
    dot;
    gdpOrder; co2Order;
    container;
    legendZ; labelZ; labelUnit;

    dotHover = (event, datum) => {
        let category = datum.category
        this.dot.filter(d=> d.category == category)
            .attr("opacity", 1)
        this.dot.filter(d=> d.category != category)
            .attr("opacity", 0.15)
        };
    dotOut = (event, datum) => 
        {this.dot.attr("opacity", 0.8)};
    
    // Constructor
    // margin -> [top, bottom, left, right]
    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;
        this.container = container;

        // chack SVG already exists
        let existingSvg = d3.select(container).select('svg');

        // If SVG exists, clear it and reuse it; otherwise create a new one
        if (!existingSvg.empty()) {
            // Clear the existing SVG
            existingSvg.selectAll('*').remove();
            this.svg = existingSvg;
        } else {
            // Create new SVG
            this.svg = d3.select(container).append('svg');
        }
        this.svg
            .classed('viz scatterplot', true)
            .attr('width', this.width)
            .attr('height', this.height);

        this.chart = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]}, ${this.margin[0]})`);
        
        this.axisX = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.height-this.margin[1]})`);
        
        this.axisY = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.margin[0]})`);
                   
        this.labelX = this.svg.append('text')
            .attr('transform', `translate(${this.width/2},${this.height})`)
            .style('text-anchor', 'middle').attr('dy',-5);
        
        this.labelY = this.svg.append('text')
            .attr('transform', `translate(0,${this.margin[0]})rotate(-90)`)
            .style('text-anchor', 'middle').attr('dx', -150).attr('dy', 30);
            
        this.dot = this.chart.selectAll("circle");

        this.title = this.svg.append('text')
            .classed('title', true)
            .attr('transform', `translate(${this.width/2},${this.margin[0]})`)
            .style('text-anchor', 'middle');

        this.legendZ = this.svg.append('g')
            .attr('transform', `translate(${this.width-this.margin[3]-15},${this.margin[0]+90})`);

        this.labelZ = this.legendZ.append('text').classed('legend', true)
            .attr('dy', -5);
        this.labelUnit = this.legendZ.append('text').classed('legend', true)
            .attr('dy', 5);
    }
        
    // Update scales based on data
    #updateScales() {
        const chartWidth = this.width - this.margin[2] - this.margin[3];
        const chartHeight = this.height - this.margin[0] - this.margin[1];
        
        // Creating scales
        this.scaleX = d3.scaleBand()
            .domain(this.gdpOrder)
            .range([0, chartWidth]).padding(1);
          
        this.scaleY = d3.scaleBand()
            .domain(this.co2Order)
            .range([chartHeight, 0]).padding(1);
            
        return this;
    }
    
    // Update axes based on scales
    #updateAxes() {
        let axisGenX = d3.axisBottom(this.scaleX);
        let axisGenY = d3.axisLeft(this.scaleY);
        
        this.axisX.call(axisGenX)
            // Remove ticks and text, keep only path
            .selectAll("text, line")
            .remove();  
        
        this.axisY.call(axisGenY)
            .selectAll("text, line")
            .remove();
        
        return this;
    }
    

    addDots(IncomeClassification, sizeDots = null) {

        // combine data
        const mergedData = IncomeClassification.map(item => {
            const sizeEntry = sizeDots ? 
                sizeDots.find(entry => entry.country === item.country) : 
                null;
            
            return {
                country: item.country,
                category: item.category,
                population: sizeEntry ? sizeEntry.population : "not available"
            };
        });
    
        // Define scale if size data provided
        let scaleZ = null;
        if (sizeDots) {
            scaleZ = d3.scaleSqrt()
                .domain([0, d3.max(sizeDots, d => d.population)])
                .range([1, 30]);
        }
    
        // Update this.data to use merged data
        this.data = mergedData;
    
        this.dot = this.dot
            .data(this.data)
            .join("circle")
            .attr("cx", d => this.scaleX(d.country))
            .attr("cy", d => this.scaleY(d.country))
            .attr("r", d => {
                if (scaleZ && d.population) {
                    return scaleZ(d.population);
                }
                return 3;
            })
            .attr("opacity", 0.8)
            .attr("fill", d => {
                if (d.category=="H") return "blue";
                if (d.category=="L") return "red";
                if (d.category=="UM") return "orange";
                if (d.category=="LM") return "yellow";
                return "#b2b2b2"
            });
    
        this.#updateEvents()

        // bubble legend
        if (sizeDots){
            // Create thresholds for radius legend
            let format = d3.format('.0f');
            let zMax = scaleZ.domain()[1];
            let legendThresholds = [zMax,zMax/4*3,zMax/2,zMax/4],
                legendOffsets = d3.cumsum(legendThresholds, d=>scaleZ(d)+3)
                    .map((d,i)=>i>0?d+d3.cumsum(legendThresholds, d=>scaleZ(d))[i-1]:d);
            // Adding radius legend
            this.legendZ
                // 2 attributes to mimic style of axes
                .attr('font-family','sans-serif')
                .attr('font-size', 10)
                .selectAll('g.key')
                .data(legendThresholds)
                .join('g')
                .classed('key', true)
                .attr('transform', (d,i)=>`translate(0,${5+legendOffsets[i]})`)
                // invoke the function for each group in the selection
                .call(group=>{
                    group.append('circle').classed('bubble', true)
                        .attr("fill", "None")
                        .style("Stroke", "black")
                        .attr('r', d=>scaleZ(d));
                    group.append('text')
                        .text(d=>format(d))
                        .attr('dy',4).attr('dx',d=>scaleZ(d)+3);
                })
            
            // tooltip    
            this.dot
                .append("title")
                .text(d => `${d.country}: \n population ${d.population}`);
        }
    }

    #updateEvents(){
        this.dot
            .on("click", (event, datum) => 
                {console.log(datum)})
            .on("mouseover", this.dotHover)
            .on("mouseout", this.dotOut)

    }

    // updates the chart with new data
    render(gdpOrder, co2Order, IncomeClassification, sizeDots=null) {
        this.data = gdpOrder;

        this.gdpOrder = gdpOrder
        this.co2Order = co2Order
        this.#updateScales();
        this.#updateAxes();
        this.addDots(IncomeClassification, sizeDots);
        return this; 
    }

    // chart labels
    setLabels(xLabel='', yLabel='', zLabel = "", zLabel2 = "") {
        this.labelX.text(xLabel);
        this.labelY.text(yLabel);
        this.labelZ.text(zLabel);
        this.labelUnit.text(zLabel2);
        return this;
    }
    
    // chart title
    setTitle(title='') {
        this.title.text(title).attr('font-style', 'italic');
        return this;
    }

    createLegend() {
        let domain = ["High Income", "Low Income", "Upper Middle Income", "Lower Middle Income"]
        this.colorScale = d3.scaleOrdinal()
            .domain(["H", "L", "UM", "LM"])
            .range(['blue', 'red', 'yellow', "orange"]);

        let legendContainer = d3.select(this.container)
            .append("div") 
            .style("display", "flex")
            .style("justify-content", "center")
            .style("flex-direction", "row")
            .style("align-items", "center")
            .style("gap", "10px")
            .style("margin-top", "10px");
      
        let legendItems = legendContainer.selectAll(".legend-item")
            .data(domain)
            .enter()
            .append("div")
            .attr("class", "legend-item")
            .style("display", "flex")
            .style("align-items", "center")
            .style("padding", "5px")
      
        // Add colored box
        legendItems.append("div")
            .style("width", "20px")
            .style("height", "20px")
            .style("margin-right", "5px")
            .style("background-color", d => this.colorScale(d));
      
        // Add text
        legendItems.append("div")
            .text(d => `${d}`)
            .style("font-size", "12px");
    }

    highlightDots(keys=[]){
        this.dot.classed('highlighted', false);
        this.dot.classed("faded", false)
        this.dot.filter(d=>keys.includes(d.category))
            .classed("highlighted", true);
        this.dot.filter(d=>!(keys.includes(d.category)))
            .classed("faded", true);
        return this;
    }

    undoHighlight(){
        this.dot.classed("highlighted", false)
        this.dot.classed("faded", false)
        this.dot.attr("opacity", 0.8);
        return this
    }

    setDotHover(f=()=>{}){
        this.dotHover = f;
        this.#updateEvents();
        return this;
    }

    setDotOut(f = (event, datum)=>{ this.dot.attr("opacity", 1)}){
        this.dotOut = f;
        this.#updateEvents();
        return this;
    }
}