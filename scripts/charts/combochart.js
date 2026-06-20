export default class ComboChart {
  // Attributes
 width; height; margin; // size 
 svg; chart; bars; line; axisX; axisY; axisY2; labelX; labelY; labelY2; title; // selections 
 scaleX; scaleY; scaleY2; // scales
 data; // internal data
 animationInProgress = false; // track animation state
 animationButton; // button for animation control
 isLine2Visible = false; // track visibility of CO2 line and axis

 // Constructor
 // margin -> [top, bottom, left, right]
 constructor(container, width, height, margin){
   
   this.width = width;
   this.height = height;
   this.margin = margin;
   
   this.svg = d3.select(container).append('svg')
     .classed('viz barchart', true)
     .attr('width', this.width).attr('height', this.height);
     
   this.chart = this.svg.append('g')
     .attr('transform', `translate(${this.margin[2]}, ${this.margin[0]})`);
         
   this.bars = this.chart.selectAll('rect.bar');
   
   this.axisX = this.svg.append('g')
     .attr('transform', `translate(${this.margin[2]},${this.height-this.margin[1]})`);
   this.axisY = this.svg.append('g')
     .attr('transform', `translate(${this.margin[2]},${this.margin[0]})`);
   this.axisY2 = this.svg.append('g')
     .attr('transform', `translate(${this.width - this.margin[3]},${this.margin[0]})`)
     .style('opacity', 0); // Hidden by default
      
   this.labelX = this.svg.append('text')
     .attr('transform', `translate(${this.width/2},${this.height})`)
     .style('text-anchor', 'middle').attr('dy',-5);
   this.labelY = this.svg.append('text')
     .attr('transform', `translate(0,${this.margin[0]})rotate(-90)`)
     .style('text-anchor', 'middle').attr('dx', -150).attr('dy', 30);
   this.labelY2 = this.svg.append('text')
     .attr('transform', `translate(${this.width},${this.margin[0]})rotate(-90)`)
     .style('text-anchor', 'middle').attr('dx', -150).attr('dy', -15)
     .style('opacity', 0); 
        
   this.title = this.svg.append('text')
     .classed('title', true)
     .attr('transform', `translate(${this.width/2},${this.margin[0]})`)
     .style('text-anchor', 'middle');
   this.addAnimationButton("div#combo-button");
 }
 
  // Adding CO2 line interactive text
addAnimationButton(container) {
  // create interactive text
  this.animationText = d3.select(container)
      .append('span')
      .attr('class', "highlighted-text")
      .style('display', 'block')  // Makes the span behave like a block element
      .style('text-align', 'center')  // Centers the text
      .style('width', '100%')  // Ensures full width
      .attr("cursor", "pointer")
      .text('Click here to analyze CO2 growth')
      .on('mouseover', function () { d3.select(this).style('color', 'darkblue'); })
      .on('mouseout', function () { d3.select(this).style('color', 'blue'); })
      .on('click', () => {
          this.animateCO2Line();
          // update content
          document.getElementById("combo-co2-description").innerHTML = 
              "We investigate the relationship between CO2 emission and GDP. Upon inspection <em>x%</em> correlation was observed.";
          document.getElementById("combo-question").innerHTML = 
              "Does the growth in GDP cause increased greenhouse gas emissions?";
          document.getElementById("combo-side-note").innerHTML = 
              "<em>Side Note: Correlation doesn't necessarily imply causation.</em>";
      });
}

 
 // Animation of CO2 line
 animateCO2Line() {
  this.bars.style("opacity", 0.8)
   if (this.animationInProgress) return;
   
   this.animationInProgress = true;
   this.isLine2Visible = true;
   
   // Show y2 axis and label with transition
   this.axisY2.transition().duration(500)
     .style('opacity', 1);
   this.labelY2.transition().duration(500)
     .style('opacity', 1);
   
   if (this.line) {
     this.line.remove();
   }
   
   // New path for the line
   this.line = this.chart.append('path')
     .attr('class', 'line')
     .attr('fill', 'none')
     .attr('stroke', 'black')
     .attr('stroke-width', 2);
   
   // Animation SetUp
   const duration = 4000; // 8 seconds
   const startTime = Date.now();
   const self = this;
   
   // Line
   const lineGenerator = d3.line()
     .x(d => this.scaleX(d.year) + this.scaleX.bandwidth()/2) 
     .y(d => this.scaleY2(d.co2_growth));  // Use scaleY2 for CO2 data
   
   // Animation function
   function animate() {
     const elapsed = Date.now() - startTime;
     const progress = Math.min(elapsed / duration, 1);
     const pointCount = Math.max(2, Math.floor(progress * self.data.length));
     const visibleData = self.data.slice(0, pointCount);
     
     // Updating the line path
     self.line.attr('d', lineGenerator(visibleData));
     if (progress < 1) {
       requestAnimationFrame(animate);
     } else {
       self.animationInProgress = false;
     }
   }
   animate();
 }
   
 #updateBars(){
   this.bars = this.bars
     .data(this.data)
     .join('rect')
     .classed('bar', true)
     .attr('x', d => this.scaleX(d.year))
     .attr('y', d => this.scaleY(Math.max(0, d.gdp_change)))
     .attr('fill', d => d.gdp_change >= 0 ? 'steelblue' : 'darkblue')
     .attr('width', this.scaleX.bandwidth())
     .attr('height', d => Math.abs(this.scaleY(d.gdp_change) - this.scaleY(0)));
 }
 
 #updateLine(){
   if (this.line) {
     this.line.remove();
     this.line = null;
   }
   
   // Reset visibility state when chart is rerendered
   this.isLine2Visible = false;
   this.axisY2.style('opacity', 0);
   this.labelY2.style('opacity', 0);
 }
 
 #updateScales(){
  let chartWidth = this.width-this.margin[2]-this.margin[3],
      chartHeight = this.height-this.margin[0]-this.margin[1];
    
  let rangeX = [0, chartWidth],
      rangeY = [chartHeight, 0];
    
  let domainX = this.data.map(d => d.year);

  // Combine GDP change and CO2 growth to create a single scale
  let combinedMin = Math.min(
    d3.min(this.data, d => d.gdp_change),
    d3.min(this.data, d => d.co2_growth)
  );
  let combinedMax = Math.max(
    d3.max(this.data, d => d.gdp_change),
    d3.max(this.data, d => d.co2_growth)
  );
  
  // Add a little padding
  combinedMin *= 1.1;
  combinedMax *= 1.1;
    
  this.scaleX = d3.scaleBand(domainX, rangeX).padding(0.2);
  this.scaleY = d3.scaleLinear([combinedMin, combinedMax], rangeY).nice();
  this.scaleY2 = this.scaleY; // Use the same scale for both axes
}
 
 #updateAxes(){
  let axisGenX = d3.axisBottom(this.scaleX).tickValues(this.scaleX.domain().filter((d, i) => i % 5 === 0)),
       axisGenY = d3.axisLeft(this.scaleY),
       axisGenY2 = d3.axisRight(this.scaleY2);
   
   this.axisX.call(axisGenX)
     .selectAll("text") 
     .attr("transform", "rotate(-45)") 
     .style("text-anchor", "end");
   
   this.axisY.call(axisGenY);
   
   // Update Y2 axis regardless of visibility to ensure it's ready when displayed
   this.axisY2.call(axisGenY2);
 }
 
 //Updating the chart with new data
 render(dataset){
   this.data = dataset;
   
   this.animationInProgress = false;
   
   this.#updateScales();
   this.#updateBars();
   this.#updateLine();  
   this.#updateAxes();
   return this; 
 }

 setLabels(labelX='', labelY='', labelY2=''){
   this.labelX.text(labelX);
   this.labelY.text(labelY);
   this.labelY2.text(labelY2);
   return this;
 }
 
 setTitle(title=''){
   this.title.text(title);
   return this;
 } 
}