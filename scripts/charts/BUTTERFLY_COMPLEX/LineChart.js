export default class LineChart {
    // Attributes
    width; height; margin;
    svg; chart; line1; line2; axisX; axisY; axisY2; labelX; labelY; title; labelY2;
    scaleX; scaleY;
    data;

    constructor(container, width, height, margin) {
        this.width = width;
        this.height = height;
        this.margin = margin;

        let existingSvg = d3.select(container).select('svg');

        if (!existingSvg.empty()) {
            existingSvg.selectAll('*').remove();
            this.svg = existingSvg;
        } else {
            this.svg = d3.select(container).append('svg');
        }
        this.svg
            .classed('viz linechart', true)
            .attr('width', this.width)
            .attr('height', this.height);

        this.chart = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]}, ${this.margin[0]})`);

        this.axisX = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.height-this.margin[1]})`);
        
        this.axisY = this.svg.append('g')
            .attr('transform', `translate(${this.margin[2]},${this.margin[0]})`);
        
        this.axisY2 = this.svg.append('g')
            .attr('transform', `translate(${this.width-this.margin[3]},${this.margin[0]})`);
        
        this.labelX = this.svg.append('text')
            .attr('transform', `translate(${this.width/2},${this.height})`)
            .style('text-anchor', 'middle').attr('dy',-5);
        
        this.labelY = this.svg.append('text')
            .attr('transform', `translate(0,${this.margin[0]})rotate(-90)`)
            .style('text-anchor', 'middle').attr('dx', -150).attr('dy', 30);
        
        this.labelY2 = this.svg.append('text')
            .attr('transform', `translate(${this.width},${this.margin[0]})rotate(-90)`)
            .style('text-anchor', 'middle').attr('dx', -150).attr('dy', -15);
        
        this.line1 = this.chart.append('path')
            .attr('class', 'line1')
            .attr('fill', 'none')
            .attr('stroke', 'green')
            .attr('stroke-width', 2);

        this.line2 = this.chart.append('path')
            .attr('class', 'line2')
            .attr('fill', 'none')
            .attr('stroke', 'red')
            .attr('stroke-width', 2);

        this.title = this.svg.append('text')
            .classed('title', true)
            .attr('transform', `translate(${this.width/2},${this.margin[0]})`)
            .style('text-anchor', 'middle');
    }
    
    updateScales() {
        const chartWidth = this.width - this.margin[2] - this.margin[3];
        const chartHeight = this.height - this.margin[0] - this.margin[1];

        this.scaleX = d3.scaleBand()
            .domain(this.data.map(d => d.year))
            .range([0, chartWidth])
            .padding(0.1);

        const maxValue = Math.max(
            d3.max(this.data, d => d.gdp_value),
            d3.max(this.data, d => d.co2)
        );

        this.scaleY = d3.scaleLinear()
            .domain([0, maxValue * 1.1])
            .range([chartHeight, 0]);
        
        return this;
    }
    
    updateAxes() {
        let axisGenX = d3.axisBottom(this.scaleX)
            .tickValues(this.scaleX.domain().filter((d, i) => i % 5 === 0));
        let axisGenY = d3.axisLeft(this.scaleY);
        let axisGenY2 = d3.axisRight(this.scaleY);
        
        this.axisX.call(axisGenX)
            .selectAll("text") 
            .attr("transform", "rotate(-45)") 
            .style("text-anchor", "end");
        
        this.axisY.call(axisGenY);
        this.axisY2.call(axisGenY2);
        
        return this;
    }
    
    // Updated animation method to draw lines from start to end
    updateLineWithAnimation(line, lineGenerator, data) {
        // Create a line interpolator that starts from the first point
        const interpolator = d3.line()
            .x(d => this.scaleX(d.year) + this.scaleX.bandwidth()/2)
            .y((d, i) => {
                if (i === 0) return this.scaleY(0);
                
                return this.scaleY(data[i][line === this.line1 ? 'gdp_value' : 'co2']);
            });

        // Initial state - line starts from the bottom
        line.attr('d', interpolator(data));

        // Animate to full line
        line.transition()
            .duration(1000)
            .attrTween('d', () => {
                const fullLine = lineGenerator(data);
                return t => {
                    // Create a line that progressively reveals the full line
                    return d3.line()
                        .x((d, i) => this.scaleX(d.year) + this.scaleX.bandwidth()/2)
                        .y((d, i) => {
                            // Interpolate between start point and full line
                            const currentY = interpolator(data.slice(0, i + 1));
                            const finalY = lineGenerator(data.slice(0, i + 1));
                            return d3.interpolate(
                                this.scaleY(0), 
                                this.scaleY(d[line === this.line1 ? 'gdp_value' : 'co2'])
                            )(t);
                        })(data.slice(0, Math.floor(t * data.length) + 1));
                };
            });
        
        return this;
    }
    
    addLegend(labels = ['GDP Value', 'CO2 Emissions']) {
        // Remove any existing legend first
        this.svg.selectAll('.legend').remove();
        
        // Create a group for the legend - positioned in the top-left
        const legend = this.svg.append('g')
            .attr('class', 'legend')
            .attr('transform', `translate(${this.margin[2] + 10}, ${this.margin[0] + 10})`);
        
        // Add legend items
        const legendItems = legend.selectAll('.legend-item')
            .data(labels)
            .enter()
            .append('g')
            .attr('class', 'legend-item')
            .attr('transform', (d, i) => `translate(0, ${i * 25})`);
        
        // Add color squares
        legendItems.append('rect')
            .attr('width', 15)
            .attr('height', 15)
            .attr('fill', (d, i) => i === 0 ? 'green' : 'red');
        
        // Add text labels
        legendItems.append('text')
            .attr('x', 25)
            .attr('y', 12)
            .text(d => d);
        
        return this;
    }

    updateLine1() {
        const lineGenerator1 = d3.line()
            .x(d => this.scaleX(d.year) + this.scaleX.bandwidth()/2)
            .y(d => this.scaleY(d.gdp_value));

        this.updateLineWithAnimation(this.line1, lineGenerator1, this.data);
        
        return this;
    }
    
    updateLine2() {
        const lineGenerator2 = d3.line()
            .x(d => this.scaleX(d.year) + this.scaleX.bandwidth()/2)
            .y(d => this.scaleY(d.co2));
        
        this.updateLineWithAnimation(this.line2, lineGenerator2, this.data);
        
        return this;
    }
    
    render(dataset) {
        this.data = dataset;
        this.updateScales();
        this.updateAxes();
        this.updateLine1();
        this.updateLine2();
        this.addLegend();
        return this;
    }

    setLabels(xLabel='', yLabel='', yLabel2='') {
        this.labelX.text(xLabel);
        this.labelY.text(yLabel);
        this.labelY2.text(yLabel2);
        return this;
    }
    
    setTitle(title='') {
        this.title.text(title).attr('font-style', 'italic');
        return this;
    }
}