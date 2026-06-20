export default class Butterfly{

    // data format: [dataid, value, color]

    width; height;

    svgL; svgR;
    bargroupL; bargroupR;
    barsL; barsR;

    data; 
    scaledValueL; scaledValueR; 
    labelsL; labelsR;

    countryLabel;
    d3ContainerL; d3ContainerR; // D3 selections
    domContainerL; domContainerR; // DOM elements

    numLabelsL;
    
    // Animation state tracking
    animated = false;
    observer = null;

    barClick = ()=>{}
    barHover = (e,d) => {let country = d.country;
            this.highlightBars([country]);}
    barOut = (e,d)=> {;
            this.highlightBars()};

    constructor(containerL, containerR){
        this.width = 300
        this.height = 300
        
        this.d3ContainerL = d3.select(containerL);
        this.d3ContainerR = d3.select(containerR);
        
        // Get the actual DOM elements - for intersection observer
        this.domContainerL = this.d3ContainerL.node();
        this.domContainerR = this.d3ContainerR.node();
       
        this.svgL = this.d3ContainerL.append("svg")
        .attr('width', this.width)
        .attr('height', this.height)
        .classed('barchart', true);

        this.svgR = this.d3ContainerR.append("svg")
        .attr('width', this.width)
        .attr('height', this.height)
        .classed('barchart', true);
        
        // call intersection observer
        this.setupIntersectionObserver();
    }
    createLegend() {
        let domain = ["Unknown", "High Income", "Low Income", "Upper Middle Income", "Lower Middle Income"]
        this.colorScale = d3.scaleOrdinal()
            .domain(["H", "L", "UM", "LM"])
            .range(['blue', 'red', 'yellow', "orange", "black"]);

        let container = document.getElementById("butterfly")
        let legendContainer = d3.select(container)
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
            .style("opacity", 0.6)
            .style("background-color", d => this.colorScale(d));
      
        // Add text
        legendItems.append("div")
            .text(d => `${d}`)
            .style("font-size", "12px");
    }
    // Intersection Observer: detect when charts are in view
    setupIntersectionObserver() {
        // observer options
        const options = {
            root: null,
            rootMargin: '0px',
            threshold: 0.2 // trigger when 20% visible
        };
        
        // observer
        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                // If either chart container is in view and not yet animated
                if (entry.isIntersecting && !this.animated) {
                    this.animateBars();
                    this.animated = true;
                    // Optional: disconnect observer after animation is triggered
                    this.observer.disconnect();
                }
            });
        }, options);
        
        this.observer.observe(this.domContainerL);
        this.observer.observe(this.domContainerR);
    }
    
    // Trigger animations for both chart sets
    animateBars() {
        // left bars
        // animate
        this.barsL
            .attr('height', 0)
            .transition()
            .duration(1000)
            .delay((d, i) => i * 100)
            .attr('height', d => this.scaledCo2(d.co2));
            
        // set labels
        setTimeout(() => {
            this.labelsL
                .attr("opacity", 0)
                .transition()
                .duration(500)
                .delay((d, i) => i * 100)
                .attr("opacity", 1);
        }, 1000);
        
        // right bars
        // Animate 
        this.barsR
            .attr('height', 0)
            .attr("y", d => this.height)
            .transition()
            .duration(1000)
            .delay((d, i) => i * 100)
            .attr('height', d => this.scaledGdp(d.gdp))
            .attr("y", d => this.height - this.scaledGdp(d.gdp));
            
        // set labels
        setTimeout(() => {
            this.labelsR
                .attr("opacity", 0)
                .transition()
                .duration(500)
                .delay((d, i) => i * 100)
                .attr("opacity", 1);
        }, 1000);
    }

    #updateScales(){
        let rangeL = [0, this.height],
            domainL = [d3.min(this.data, d=>d.co2), d3.max(this.data, d=>d.co2)];
        this.scaledCo2= d3.scaleSqrt(domainL, rangeL).nice();

        let rangeR = [0, this.height],
            domainR = [d3.min(this.data, d=>d.gdp), d3.max(this.data, d=>d.gdp)];
        this.scaledGdp = d3.scaleSqrt(domainR, rangeR).nice();
    }

    #constructLeftBars(){
        let barwidth = this.width/10
        this.bargroupL = this.svgL.append("g")
        this.barsL = this.bargroupL.selectAll("rect")
        .data(this.data, d => d.co2)
        .join(
            enter => enter.append("rect"),
            update => update,
            exit => exit.remove()
        )
        .classed('bar', true)
        .attr('x', (d,i)=>i*barwidth)
        .attr('height', 0)  // Start from zero
        .attr("width", `${barwidth}px`)
        .attr("y", d => 0)
        .attr('fill', d =>d.color)
        .attr("opacity", 0.4)
        .attr("stroke", "black");

        this.labelsL = this.bargroupL.selectAll(".bar-label")
        .data(this.data, d => d.co2)
        .join(
            enter => enter.append("text"),
            update => update,
            exit => exit.remove()
        )
        .classed("bar-label", true)
        .text(d => d.co2)
        .attr("x", (d, i) => ((i * barwidth ) + (barwidth/2) ))// Center labelling
        .attr("y", d => (this.scaledCo2(d.co2) / 2)) // label inside bar
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "bold")
        .attr("opacity", 0)  // Start invisible
        .attr("transform", (d, i) => {
            let x = (i * barwidth) + (barwidth / 2);
            let y = (this.scaledCo2(d.co2) / 2);
            return `rotate(-90, ${x}, ${y})`; // Rotate -90° inside bars
        });

    }

    #constructRightBars(){
        let barwidth = this.width/10
        // barplot area
        this.bargroupR = this.svgR.append("g")
        // create each bar
        this.barsR = this.bargroupR.selectAll("rect")
        .data(this.data, d => d.gdp)
        .join(
            enter => enter.append("rect"),
            update => update,
            exit => exit.remove()
        )
        .classed('bar', true)
        .attr('x', (d,i)=>i*barwidth)
        .attr('height', 0)
        .attr("width", `${barwidth}px`)
        .attr("y", d => this.height)
        .attr('fill', d =>d.color)
        .attr("opacity", 0.4)
        .attr("stroke", "black");

        // label the bars
        this.labelsR = this.bargroupR.selectAll(".bar-label")
        .data(this.data, d => d.gdp)
        .join(
            enter => enter.append("text"),
            update => update,
            exit => exit.remove()
        )
        .classed("bar-label", true)
        .text(d => d.gdp)
        .attr("x", (d, i) => (i * barwidth) + (barwidth / 2)) // Center labelling
        .attr("y", d => this.height - this.scaledGdp(d.gdp) + (this.scaledGdp(d.gdp) / 2)) // label inside bar
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "bold")
        .attr("opacity", 0)  // Start invisible
        .attr("transform", (d, i) => {
            let x = (i * barwidth) + (barwidth / 2);
            let y = this.height - this.scaledGdp(d.gdp) + (this.scaledGdp(d.gdp) / 2);
            return `rotate(-90, ${x}, ${y})`; // Rotate -90° inside bars
        });
        
        // interactions
        this.#updateEvents()
    }

    #updateEvents(){
        this.barsL
        .on("mouseover", this.barHover)
        .on("mouseout", this.barOut)
        .on("click", (event, datum) =>  
            {this.barClick(event, datum)
                document.querySelectorAll('.butterfly-description').forEach(element => {
                    element.remove(); // Hides the element but keeps its space
                    
                })
            });
        this.barsR
        .on("mouseover", this.barHover)
        .on("mouseout", this.barOut)
        .on("click", (event, datum) =>  
            {this.barClick(event, datum)
                document.querySelectorAll('.butterfly-description').forEach(element => {
                    element.remove(); // Hides the element but keeps its space
                    
                })
            });
    }

    setBarClick(f = ()=>{}){ 
        // register new callback 
        this.barClick = f; 
        // rebind callback to event 
        this.#updateEvents(); 
        // return this for chaining 
        return this; 
    }

    // allow an optional tag to set on bars, e.g., 'selected'
    highlightBars(keys=[]){
        this.barsL.classed('highlighted', false);
        this.barsR.classed('highlighted', false);
        this.barsL.filter(d=>keys.includes(d.country))
            .classed('highlighted', true);
        this.barsR.filter(d=>keys.includes(d.country))
            .classed('highlighted', true);
        return this;
    }

    setCountryLabel(containerContryLabel,data){

        this.countryLabel = d3.select(containerContryLabel)
        .selectAll("div")
        .data(data.map(d=>d.country))
        .join("div")
        .classed("country-label", true)
        .text(d => d)
        .attr("height", "30px")
        .attr("text-align", "center")
        .style("justify-content", "center");
    }

    render(data){
        this.data = data;
        this.#updateScales()
        this.#constructLeftBars()
        this.#constructRightBars()
        this.createLegend();
        return this;
    }
}