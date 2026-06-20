export default class BubbleChart{
// TODO
    // change legend

    // data format: [country, xvalue, yvalue, size, color]

    // Object properties
    width; height; margin;
    svg; chart; dots; axisX; axisY; labelX; labelY; legendZ; labelZ;
    scaleX; scaleY; scaleZ;
    data; brush; brushGroup;
    chartWidth; chartHeight; title;

    Click = ()=>{}

    
    // default: 
    constructor(container, width, height, margin){
        this.width = width;
        this.height = height;
        this.margin = margin;
        this.container = container;
        this.tooltipId = "bubble-chart-tooltip-" + Math.random().toString(36).substr(2, 9); 
        


        // create svg
        this.svg = d3.select(container).append('svg')
            .classed('bubblechart vis', true)
            .attr('width', this.width).attr('height', this.height);
        
        // padding
        this.chart = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.margin[0]})`);
            // translate(x,y)
            // moves <g> x pixels right, y pixels down 

        this.bubbles = this.chart.selectAll('circle.bubble');

        this.axisX = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.height-this.margin[1]})`);
        this.axisY = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.margin[0]})`);
        this.legendZ = this.svg.append('g')
            .attr('transform', `translate(${this.width-this.margin[3]+20},${this.margin[0]})`);
        
        this.labelX = this.svg.append('text').classed('legend', true)
            .attr('transform', `translate(${this.width/2},${this.height})`)
            .style('text-anchor', 'middle').attr('dy',-5);
        this.labelY = this.svg.append('text').classed('legend', true)
            .attr('transform', `translate(0,${this.margin[0]})rotate(-90)`)
            .style('text-anchor', 'end').attr('dy',15);
        this.labelZ = this.legendZ.append('text').classed('legend', true)
            .attr('dy', 5);

        // brush
        this.brushGroup = this.chart.append('g')
            .attr('class', 'brush');
        
            this.title = this.svg.append('text')
            .classed('title', true)
            .attr('transform', `translate(${this.width/2},${this.margin[0]})`)
            .style('text-anchor', 'middle');

    }

    
    #updateScales(){
        this.chartWidth = this.width-this.margin[2]-this.margin[3],
        this.chartHeight = this.height-this.margin[0]-this.margin[1];
        let rangeX = [0, this.chartWidth],
            rangeY = [this.chartHeight, 0],
            rangeZ = [0, 30];

        let domainX = [Math.min(0, d3.min(this.data, d=>d[1])), d3.max(this.data, d=>d[1])],
            domainY = [Math.min(0, d3.min(this.data, d=>d[2])), d3.max(this.data, d=>d[2])],
            domainZ = [0, d3.max(this.data, d=>d[3])];

        this.scaleX = d3.scaleLinear(domainX, rangeX).nice();
        this.scaleY = d3.scaleLinear(domainY, rangeY).nice();
        this.scaleZ = d3.scaleSqrt(domainZ, rangeZ).nice();
    }

    #updateAxes(){
        let axisGenX = d3.axisBottom(this.scaleX),
            axisGenY = d3.axisLeft(this.scaleY);
        this.axisX.call(axisGenX);
        this.axisY.call(axisGenY);

         

        // Create thresholds for radius legend
        let format = d3.format('.0f');
        let zMax = this.scaleZ.domain()[1];
        let legendThresholds = [zMax,zMax/4*3,zMax/2,zMax/4],
            legendOffsets = d3.cumsum(legendThresholds, d=>this.scaleZ(d)+3)
                .map((d,i)=>i>0?d+d3.cumsum(legendThresholds, d=>this.scaleZ(d))[i-1]:d);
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
                    .attr('r', d=>this.scaleZ(d));
                group.append('text')
                    .text(d=>format(d))
                    .attr('dy',4).attr('dx',d=>this.scaleZ(d)+3);
        })
    }

    #updateBubbles(){
        this.bubbles = this.bubbles
            .data(this.data, d=>d[0])
            .join('circle')
            .classed('bubble', true)
            .attr('cx', d=>this.scaleX(d[1]))
            .attr('cy', d=>this.scaleY(d[2]))
            .attr('r', d=>this.scaleZ(d[3]))
            .attr("fill", d=>d[4])
            .attr('opacity', 1)
            .attr("stroke", "black");
        this.bubbles
            .on("mouseover", (event, datum) => 
                {this.bubbles.attr("opacity", 0.4);
                d3.select(event.target).attr("opacity", 1)
                })
            .on("mouseout", (event, datum) =>
                {this.bubbles.attr("opacity", 1)                    
                })
            .on("click", (event, datum) =>  {console.log(datum) 
                                            this.Click(event, datum)});

        // FIX - label bubbles? - SOURCE: lab4 tree label
        this.bubbles.selectAll('text').data(d=>[d])
        .join('text')
        .attr('text-anchor', 'middle')
        .attr('dy', -10)
        .attr('font-size', 10)
        .text(d=>d[2])

        // tooltip    
        this.bubbles.selectAll("title")
            .data(d=>[d])
            .join('title') 
            .text(d=>`${d[0]}: \n population ${d[3]}\n GDP percapita ${d[1]} \n Percapita Co2 emission ${d[2]} `);
    }
    createLegend() {
        let domain = ["Unknown", "High Income", "Low Income", "Upper Middle Income", "Lower Middle Income"]
        this.colorScale = d3.scaleOrdinal()
            .domain(["H", "L", "UM", "LM"])
            .range(['blue', 'red', 'yellow', "orange", "black"]);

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
    setTitle(title='') {
        this.title.text(title).attr('font-style', 'italic');
        return this;
    }
    // // allow an optional tag to set, e.g., 'selected'
    // highlightBubble(keys=[]){
    //     this.bubbles.classed('highlighted', false);
    //     this.bubbles.filter(d=>keys.includes(d[0]))
    //         .classed("highlighted", true);
    //     return this;
    // }


    // // BRUSH FUNCTIONS
    // setupBrush(){
    //     // Create a D3 brush with the calculated dimensions
    //     this.brush = d3.brush()
    //         .extent([[0, 0], [this.chartWidth, this.chartHeight]])  // brush area
    //         .on('start brush end', (event) => this.#brushed(event));
        
    //     // Add the brush to its designated group
    //     this.brushGroup.call(this.brush);
    // }
    // // (start, during, end)
    // #brushed(event) {
    //     // reset
    //     this.bubbles
    //         .classed('highlighted', false);

    //     const [[x0, y0], [x1, y1]] = event.selection;

    //     // Then filter to select only bubbles inside the selection and apply the highlighted style
    //     this.bubbles.filter(d => {
    //             const cx = this.scaleX(d[1]);
    //             const cy = this.scaleY(d[2]);
    //             return (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1);
    //         })
    //         .classed('highlighted', true)
    // }
    // clearBrush() {
    //     this.brushGroup.call(this.brush.clear);
    //     this.bubbles
    //         .attr('opacity', 0.7)
    //         .attr('stroke', null);
    // }



    render(dataset){
        this.data = dataset;
        this.#updateScales();
        this.#updateBubbles();
        this.#updateAxes();
        this.createLegend();
        return this;
    }

    setLabels(labelX='x values', labelY='y values', labelZ="Population(in billions)"){
        this.labelX.text(labelX);
        this.labelY.text(labelY);
        this.labelZ.text(labelZ);
        return this;
    }

}
