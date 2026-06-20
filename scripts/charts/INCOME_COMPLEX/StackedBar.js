export default class StackedBar {
    // Attributes
    container;
    width; height; margin; // size 
    svg1; svg2;
    bar1; bar2;
    title; 
    xScale
    data;
    
    barHover = ()=>{};
    barOut = ()=>{};

    constructor(container){
        this.container = container
        this.width = 500;
        this.height = 50;
        this.margin = {top: 20, right: 20, bottom: 30, left: 40};

        this.xScale = d3.scaleLinear()
            .domain([0, 100]) // percentage
            .range([0, this.width]);
        
    }

  

    renderBar1(data, title){
        // preparing data
        let currentPosition = 0;
        let stackedData = data.map(d => {
            let obj = {
                category: d.category,
                value: d.value,
                start: currentPosition,
                end: currentPosition + d.value
            };
            currentPosition += d.value;
            return obj;
        });
        this.data = stackedData
    
        // define colors
        this.colorScale = d3.scaleOrdinal()
            .domain(this.data.map(d => d.category))
            .range(['blue', 'red', 'yellow', "orange"]);
    
        this.svg1 = d3.select(this.container)
            .append("svg")
            .attr("width", this.width + this.margin.left + this.margin.right)
            .attr("height", this.height + this.margin.top + this.margin.bottom)
            .append("g")
            .attr("transform", `translate(${this.margin.left},${this.margin.top})`);
    
        this.bar1 = this.svg1.selectAll(".bar-group")
            .data(this.data)
            .enter()
            .append("g")
            .attr("class", "bar-group");
    
        // Append rectangles
        this.bar1Rects = this.bar1.append("rect")
            .attr("class", "bar")
            .attr("x", d => this.xScale(d.start))
            .attr("y", 20)
            .attr("width", d => this.xScale(d.end - d.start))
            .attr("height", 30)
            .attr("fill", d => this.colorScale(d.category))
            .attr("opacity", 0.8);
        
        // percentage labels
        this.bar1.append("text")
            .attr("class", "bar-label")
            .attr("x", d => this.xScale(d.start) + this.xScale(d.end - d.start) / 2)
            .attr("y", 40)
            .text(d => `${d.value}%`)
            .attr("text-anchor", "middle")
            .attr("fill", "black")
            .attr("font-weight", "bold");
        
        this.svg1.append("text").text(title)
    
        this.#updateEvents()
    }
        
    renderBar2(data, title){
        // preparing data
        let currentPosition = 0;
        let stackedData = data.map(d => {
            let obj = {
                category: d.category,
                value: d.value,
                start: currentPosition,
                end: currentPosition + d.value
            };
            currentPosition += d.value;
            return obj;
        });
        this.data = stackedData
        
        // define colors
        this.colorScale = d3.scaleOrdinal()
            .domain(this.data.map(d => d.category))
            .range(['blue', 'red', 'yellow', "orange"]);
    
        this.svg2 = d3.select(this.container)
            .append("svg")
            .attr("width", this.width + this.margin.left + this.margin.right)
            .attr("height", this.height + this.margin.top + this.margin.bottom)
            .append("g")
            .attr("transform", `translate(${this.margin.left},${this.margin.top})`);
    
        this.bar2 = this.svg2.selectAll(".bar-group")
            .data(this.data)
            .enter()
            .append("g")
            .attr("class", "bar-group");
          
        // Append rectangles
        this.bar2Rects = this.bar2.append("rect")
            .attr("class", "bar")
            .attr("x", d => this.xScale(d.start))
            .attr("y", 20)
            .attr("width", d => this.xScale(d.end - d.start))
            .attr("height", 30)
            .attr("fill", d => this.colorScale(d.category))
            .attr("opacity", 0.8);
        
        // percentage labels
        this.bar2.append("text")
            .attr("class", "bar-label")
            .attr("x", d => this.xScale(d.start) + this.xScale(d.end - d.start) / 2)
            .attr("y", 40)
            .text(d => `${d.value}%`)
            .attr("text-anchor", "middle")
            .attr("fill", "black")
            .attr("font-weight", "bold");
        
        this.svg2.append("text").text(title)
    
        this.#updateEvents()
    }
        
    #updateEvents(){
        if (this.bar1Rects && this.bar2Rects) {
            [this.bar1Rects, this.bar2Rects].forEach(bars => {
                bars.on("mouseover", this.barHover)
                .on("mouseout", this.barOut);   
            });
        }
    }

    createLegend() {
        let legendContainer = d3.select(this.container)
            .append("div") 
            .style("display", "flex")
            .style("justify-content", "center")
            .style("flex-direction", "row")
            .style("align-items", "center")
            .style("gap", "10px")
            .style("margin-top", "10px")
            .style("width", "fit-content");
      
        let legendItems = legendContainer.selectAll(".legend-item")
            .data(this.data)
            .enter()
            .append("div")
            .attr("class", "legend-item")
            .style("display", "flex")
            .style("align-items", "center")
            .style("padding", "0px")
      
        // Add colored box
        legendItems.append("div")
            .style("width", "20px")
            .style("height", "20px")
            .style("margin-right", "5px")
            .style("background-color", d => this.colorScale(d.category));
      
        // Add text
        legendItems.append("div")
            .text(d => {
                if (d.category == "H"){
                    return "High Income"
                } else if (d.category == "L"){
                    return "Low Income"
                } else if (d.category == "UM"){
                    return "Upper Middle Income"
                } else if (d.category == "LM"){
                    return "Lower Middle Income"
                }
            })
            .style("font-size", "12px");
      }

    highlightBars(keys=[]){
        this.bar1Rects.classed('highlighted', false);
        this.bar2Rects.classed('highlighted', false);
        this.bar1Rects.classed("faded", false);
        this.bar2Rects.classed("faded", false);
        this.bar1Rects.filter(d=>keys.includes(d.category))
            .classed("highlighted", true);
        this.bar2Rects.filter(d=>keys.includes(d.category))
            .classed("highlighted", true);
        this.bar1Rects.filter(d=>!(keys.includes(d.category)))
            .classed("faded", true);
        this.bar2Rects.filter(d=>!(keys.includes(d.category)))
            .classed("faded", true);
        return this;
    }

    undoHighlight(){
        this.bar1Rects.classed("highlighted", false)
        this.bar2Rects.classed("highlighted", false)
        this.bar1Rects.classed("faded", false)
        this.bar2Rects.classed("faded", false)
        this.bar1Rects.attr("opacity", 0.8);
        this.bar2Rects.attr("opacity", 0.8);
        return this
    }

    setBarHover(f=()=>{}){
        this.barHover = f;
        this.#updateEvents();
        return this;
    }

    setBarOut(f = (event, datum)=>{
    this.bar2Rects.attr("opacity", 1);
    this.bar2Rects.attr("opacity", 1);}){
        this.barOut = f;
        this.#updateEvents();
        return this;
    }
}