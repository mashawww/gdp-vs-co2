export default class Map {
    width;
    height;
    
    svg;
    mapGroup;
    pointGroup;
    infoPanel;
    
    projection;
    pathGen;
    
    zoom;
    
    regions;
    data;
    
    // animation properties
    yearDisplay;
    playButton;
    yearSlider;
    legendContainer;
    playing = false;
    animationId;
    animationTimeout;
    currentYear;
    startYear;
    endYear;
    dataByYear = {};
    dataByCountry = {};
    colorScale;
    maxValue = 0;
    
    yearColumn;
    regionColumn;
    dataColumn;
    dataLabel;
    colorRange;
    options;
    
    // New properties for country zoom and data display
    selectedCountry = null;
    countryDataPanel;
    
    constructor(container, width = 960, height = 500) {
        this.width = width;
        this.height = height;
        
        // Create a container div to hold the map and info panel
        const vizContainer = document.createElement('div');
        vizContainer.className = 'viz-container';
        vizContainer.style.position = 'relative';
        vizContainer.style.width = `${width}px`;
        vizContainer.style.height = `${height}px`;
        container.appendChild(vizContainer);
        
        this.svg = d3.select(vizContainer).append('svg')
            .classed('viz map', true)
            .attr('width', width)
            .attr('height', height);
        
        this.mapGroup = this.svg.append('g')
            .classed('map', true);
        
        this.pointGroup = this.svg.append('g')
            .classed('points', true);
        
        // Create the country data panel
        this.countryDataPanel = document.createElement('div');
        this.countryDataPanel.className = 'country-data-panel';
        this.countryDataPanel.style.position = 'absolute';
        this.countryDataPanel.style.right = '10px';
        this.countryDataPanel.style.top = '10px';
        this.countryDataPanel.style.width = '250px';
        this.countryDataPanel.style.maxHeight = `${height - 20}px`;
        this.countryDataPanel.style.background = 'rgba(255, 255, 255, 0.9)';
        this.countryDataPanel.style.border = '1px solid #ccc';
        this.countryDataPanel.style.borderRadius = '5px';
        this.countryDataPanel.style.padding = '10px';
        this.countryDataPanel.style.overflow = 'auto';
        this.countryDataPanel.style.display = 'none';
        this.countryDataPanel.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
        vizContainer.appendChild(this.countryDataPanel);
        
        // Create a close button for the data panel
        const closeButton = document.createElement('button');
        closeButton.textContent = '×';
        closeButton.style.position = 'absolute';
        closeButton.style.right = '5px';
        closeButton.style.top = '5px';
        closeButton.style.background = 'none';
        closeButton.style.border = 'none';
        closeButton.style.fontSize = '16px';
        closeButton.style.cursor = 'pointer';
        closeButton.addEventListener('click', () => this.resetZoom());
        this.countryDataPanel.appendChild(closeButton);
        
        this.#setZoom();
    }
    
    #setZoom() {
        this.zoom = d3.zoom()
            .extent([[0, 0], [this.width, this.height]])
            .translateExtent([[0, 0], [this.width, this.height]])
            .scaleExtent([1, 8])
            .on('zoom', ({ transform }) => {
                this.mapGroup.attr('transform', transform);
                this.pointGroup.attr('transform', transform);
            });
        
        this.svg.call(this.zoom);
    }
    
    loadData(topojsonData) {
        this.regions = topojson.feature(topojsonData, topojsonData.objects.countries);
        this.baseMap();
    }
    
    #renderMap(projection) {
        this.projection = projection()
            .fitSize([this.width, this.height], this.regions);
        
        this.pathGen = d3.geoPath()
            .pointRadius(4)
            .projection(this.projection);
        
        this.mapGroup.selectAll('path.region')
            .data(this.regions.features)
            .join('path')
            .classed('region', true)
            .attr('d', this.pathGen)
            .style('fill', '#C7D9DD')
            .style('stroke', '#a6a6a6')
            .style('stroke-width', 0.5)
            .style('cursor', 'pointer')
            .on('mouseover', (event, d) => {
                if (this.selectedCountry !== d.properties.name) {
                    d3.select(event.currentTarget).style('fill', '#4F959D');
                }
            })
            .on('click', (event, d) => {
                this.zoomToCountry(d);
            })
            .on('mouseout', (event, d) => {
                d3.select(event.currentTarget).style('fill', '#f2f2f2');
            })
            .append('title')
            .text(d => d.properties.name || '');
        
        const graticule = d3.geoGraticule();
        this.mapGroup.append('path')
            .datum(graticule.outline)
            .classed('outline', true)
            .attr('d', this.pathGen)
            .style('fill', 'none')
            .style('stroke-width', 1);
    }
    
    baseMap(projection = d3.geoNaturalEarth1) {
        if (this.regions) {
            this.#renderMap(projection);
        }
    }
    
    //  animation interface 
    setupTimeLapseAnimation(container, countryData, options = {}) {
        // reset values to ensure no leftover data from previous 
        this.maxValue = 0;
        this.dataByYear = {};
        this.options = options;
        
        let {
            yearColumn = 'year', 
            regionColumn = 'Region', 
            dataColumn = 'co2_including_luc',
            dataLabel = 'CO2 emissions (incl. land use change)',
            startYear = 1861, 
            endYear = 2021,
            colorRange = ["#FFA500", "#FF4500", "#8B0000"],
            useThresholdScale = false,
            thresholdDomain = [],
            thresholdRange = []
        } = options;
        
        if (dataColumn=="gdp"){
            endYear = 2018;
        }

        // store the configurations
        this.yearColumn = yearColumn;
        this.regionColumn = regionColumn;
        this.dataColumn = dataColumn;
        this.dataLabel = dataLabel; 
        this.startYear = startYear;
        this.endYear = endYear;
        this.colorRange = colorRange;
        
        console.log(`Setting up map with data column: ${this.dataColumn}`);
        
        // create controls container
        const controlsContainer = document.createElement('div');
        controlsContainer.className = 'map-controls';
        controlsContainer.style.margin = '10px';
        const header = document.getElementById("header")
        header.appendChild(controlsContainer)

        const legendContainer = document.createElement('div');
        legendContainer.className = 'legend-container';
        legendContainer.style.margin = '10px';
        container.parentNode.insertBefore(legendContainer, legendContainer.nextSibling);
        
        // year display
        this.yearDisplay = document.createElement('div');
        this.yearDisplay.className = 'year-display';
        this.yearDisplay.style.fontSize = '14px';
        this.yearDisplay.style.fontWeight = 'bold';
        this.yearDisplay.style.margin = '10px 0';
        controlsContainer.appendChild(this.yearDisplay);
        
        // play/pause button
        this.playButton = document.createElement('button');
        this.playButton.textContent = 'Play';
        this.playButton.style.padding = '5px 15px';
        this.playButton.style.marginRight = '10px';
        controlsContainer.appendChild(this.playButton);
    
        // year slider
        this.yearSlider = document.createElement('input');
        this.yearSlider.type = 'range';
        this.yearSlider.min = startYear.toString();
        this.yearSlider.max = endYear.toString();
        this.yearSlider.value = startYear.toString();
        this.yearSlider.style.width = '300px';
        this.yearSlider.style.marginRight = '10px';
        controlsContainer.appendChild(this.yearSlider);
     
        // legend container
        if (!this.legendContainer) {
            this.legendContainer = document.createElement('div');
            this.legendContainer.className = 'legend';
            this.legendContainer.style.display = 'flex';
            this.legendContainer.style.alignItems = 'center';
            this.legendContainer.style.margin = '15px 0';
            legendContainer.appendChild(this.legendContainer);
        }
        
        this.currentYear = startYear;
        
        this.processData(countryData);
        
        this.updateMapForYear(this.currentYear);
        
        this.setupEventListeners();
        
        this.createLegend();
    }
    
    processData(countryData) {
        console.log(`Processing data using column: ${this.dataColumn}`);
        
        // verify the data has the required columns
        if (countryData.length > 0) {
            const firstRow = countryData[0];
            if (!(this.yearColumn in firstRow)) {
                console.error(`Year column "${this.yearColumn}" not found in data`);
            }
            if (!(this.regionColumn in firstRow)) {
                console.error(`Region column "${this.regionColumn}" not found in data`);
            }
            if (!(this.dataColumn in firstRow)) {
                console.error(`Data column "${this.dataColumn}" not found in data`);
            }
        }
        
        // extract year from the data
        const getYear = d => {
            if (d[this.yearColumn] instanceof Date) {
                return d[this.yearColumn].getFullYear();
            } else if (typeof d[this.yearColumn] === 'string') {
                return new Date(d[this.yearColumn]).getFullYear();
            } else {
                return d[this.yearColumn];
            }
        };
        
        // group data by year
        this.dataByYear = d3.group(countryData, getYear);
        
        // Also group by country for easy access when displaying country details
        this.dataByCountry = d3.group(countryData, d => d[this.regionColumn]);
        
        // find max value
        this.dataByYear.forEach((yearData, year) => {
            const countryLookup = {};
            yearData.forEach(d => {
                countryLookup[d[this.regionColumn]] = d;

                // find max value for color scale
                const value = parseFloat(d[this.dataColumn]) || 0;
                if (value > this.maxValue) {
                    this.maxValue = value;
                }
            });
            this.dataByYear.set(year, countryLookup);
        });
        
        console.log(`Max value for ${this.dataColumn}: ${this.maxValue}`);
        
        if (this.options && this.options.useThresholdScale) {
            // use threshold scale with specific domain and range
            this.colorScale = d3.scaleThreshold()
                .domain(this.options.thresholdDomain)
                .range(this.options.thresholdRange);
        } else {
            // use linear scale 
            this.colorScale = d3.scaleLinear()
                .domain([0, this.maxValue / 2, this.maxValue]) 
                .range(this.colorRange);  
        }
    }
    
    updateMapForYear(year) {
        this.yearDisplay.textContent = `Year: ${year}`;
        this.yearSlider.value = year;
        
        const yearData = this.dataByYear.get(+year) || {};
        
        // update map colors based on the selected data column
        this.mapGroup.selectAll('path.region')
            .style('fill', d => {
                const countryName = d.properties.name;
                
                // If this is the selected country, highlight it differently
                if (countryName === this.selectedCountry) {
                    return '#4F959D'; // Highlight color for selected country
                }
                
                const countryData = yearData[countryName];
                
                if (countryData && countryData[this.dataColumn] !== undefined) {
                    const value = parseFloat(countryData[this.dataColumn]) || 0;
                    if (value==0){ return "#f2f2f2"}
                    else{return this.colorScale(value)}
                    
                }
                return '#f2f2f2'; // default color for no data
            })
            .on('mouseover', (event, d) => {
                const countryName = d.properties.name;
                const countryData = yearData[countryName];
                
                let tooltipText = countryName;
                if (countryData && countryData[this.dataColumn] !== undefined) {
                    const value = parseFloat(countryData[this.dataColumn]) || 0;
                    tooltipText += `: ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${this.dataLabel}`;
                } else {
                    tooltipText += `: No data available`;
                }
                
                if (countryName !== this.selectedCountry) {
                    d3.select(event.currentTarget)
                        .style('stroke-width', 1.5)
                        .style('stroke', '#000')
                        .style('fill', '#4F959D');
                }
                    
                d3.select(event.currentTarget).select('title')
                    .text(tooltipText);
            })
            .on('mouseout', (event, d) => {
                const countryName = d.properties.name;
                
                // Skip if this is the selected country
                if (countryName === this.selectedCountry) {
                    return;
                }
                
                const countryData = yearData[countryName];
                
                let fillColor = '#f2f2f2'; // default color
                if (countryData && countryData[this.dataColumn] !== undefined) {
                    const value = parseFloat(countryData[this.dataColumn]) || 0;
                    if (value==0){fillColor = '#f2f2f2'}
                    else {fillColor = this.colorScale(value)}
                    ;
                }
                
                d3.select(event.currentTarget)
                    .style('stroke-width', 0.5)
                    .style('stroke', '#a6a6a6')
                    .style('fill', fillColor);
            });
        
        // If a country is selected, update its data panel
        if (this.selectedCountry) {
            this.updateCountryDataPanel(this.selectedCountry, year);
        }
    }
    
    setupEventListeners() {
        this.playButton.addEventListener('click', () => {
            if (this.playing) {
                this.pauseAnimation();
            } else {
                // start animation
                this.playButton.textContent = 'Pause';
                this.animate();
            }
            this.playing = !this.playing;
        });
        
        this.yearSlider.addEventListener('input', (event) => {
            if (this.playing) {
                this.pauseAnimation();
            }
            
            this.currentYear = +event.target.value;
            this.updateMapForYear(this.currentYear);
        });
    }
    
    pauseAnimation() {
        cancelAnimationFrame(this.animationId);
        clearTimeout(this.animationTimeout);
        this.playButton.textContent = 'Play';
        //this.playing = false;
    }
    
    animate() {
        this.currentYear++;
        
        if (this.currentYear > +this.yearSlider.max) {
            this.currentYear = +this.yearSlider.min;
        }
        
        this.updateMapForYear(this.currentYear);

        this.animationTimeout = setTimeout(() => {
            if (this.playing) {
                this.animationId = requestAnimationFrame(() => this.animate());
            }
        }, 100);
    }
    createLegend() {
        // Clear the entire legend container
        this.legendContainer.innerHTML = '';
        
        // Update the subheading with current data label
        const legendTitle = document.getElementById('subheading');
        if (legendTitle) {
            legendTitle.textContent = this.dataLabel;
        }
        
        // Create different legend types based on scale type
        if (this.options && this.options.useThresholdScale) {
            this.createThresholdLegend();
        } else {
            this.createLinearLegend();
        }
    }
    
    createLinearLegend() {
        const gradientWidth = 200;
        const legendHeight = 50;
        
        const legendSvg = d3.select(this.legendContainer)
            .append('svg')
            .attr('width', gradientWidth + 50) 
            .attr('height', legendHeight);
        
        const gradientId = `legend-gradient-${Math.random().toString(36).substr(2, 9)}`;
        
        // linear gradient
        const defs = legendSvg.append('defs');
        const linearGradient = defs.append('linearGradient')
            .attr('id', gradientId)
            .attr('x1', '0%')
            .attr('y1', '0%')
            .attr('x2', '100%')
            .attr('y2', '0%');
        
        // color stops
        this.colorRange.forEach((color, i) => {
            linearGradient.append('stop')
                .attr('offset', `${i * 100 / (this.colorRange.length - 1)}%`)
                .attr('stop-color', color);
        });
        
        // legend 
        legendSvg.append('rect')
            .attr('x', 0)
            .attr('y', 5)
            .attr('width', gradientWidth)
            .attr('height', 15)
            .style('fill', `url(#${gradientId})`);
        
        // scale labels 
        legendSvg.append('text')
            .attr('x', 0)
            .attr('y', 30)
            .style('font-size', '10px')
            .text('0');
        
        legendSvg.append('text')
            .attr('x', gradientWidth - 30)
            .attr('y', 30)
            .style('font-size', '10px')
            .text(this.maxValue.toLocaleString(undefined, { maximumFractionDigits: 0 }));
    }
    
    createThresholdLegend() {
        // threshold-based legend
        const legendWidth = 300;
        const legendHeight = 50;
        const legendSvg = d3.select(this.legendContainer)
            .append('svg')
            .attr('width', legendWidth)
            .attr('height', legendHeight);
    
        //  domain and range from options
        const breakpoints = this.options.thresholdDomain;
        const colors = this.options.thresholdRange;
    
        const blockWidth = legendWidth / colors.length;
    
        colors.forEach((color, i) => {
            legendSvg.append('rect')
                .attr('x', i * blockWidth)
                .attr('y', 5)
                .attr('width', blockWidth)
                .attr('height', 20)
                .style('fill', color);
        
            if (i < breakpoints.length) {
                const label = i === 0 ? '0' : breakpoints[i - 1].toLocaleString();
                legendSvg.append('text')
                    .attr('x', i * blockWidth + 5)
                    .attr('y', 40)
                    .attr('text-anchor', 'start')
                    .style('font-size', '10px')
                    .text(label);
            }
        });
    
        if (breakpoints.length > 0) {
            legendSvg.append('text')
                .attr('x', legendWidth - 5)
                .attr('y', 40)
                .attr('text-anchor', 'end')
                .style('font-size', '10px')
                .text(this.maxValue.toLocaleString(undefined, { maximumFractionDigits: 0 }));
        }
    }
    
    // click to zoom
    
    zoomToCountry(country) {

        // reset zoom
        if (this.selectedCountry === country.properties.name) {
            this.resetZoom();
            return;
        } else if (this.selectedCountry){
            this.resetZoom();
            this.mapGroup.selectAll('path.region')
                .style('stroke', '#a6a6a6')
                .style('stroke-width', 0.5);
        }
        
        // pause animation 
        if (this.playing) {
            this.pauseAnimation();
        }
        
        // pause animation 
        if (this.playing) {
            this.pauseAnimation();
        }
        
        // set the selected country
        this.selectedCountry = country.properties.name;
        
        // calculate bounds for the selected country
        const bounds = this.pathGen.bounds(country);
        const dx = bounds[1][0] - bounds[0][0];
        const dy = bounds[1][1] - bounds[0][1];
        const x = (bounds[0][0] + bounds[1][0]) / 2;
        const y = (bounds[0][1] + bounds[1][1]) / 2;
        
        // define scale factor
        const scale = 0.8 / Math.max(dx / this.width, dy / this.height);
        const translate = [this.width / 2 - scale * x, this.height / 2 - scale * y];
        
        // apply the zoom transform
        this.svg.transition()
            .duration(750)
            .call(
                this.zoom.transform,
                d3.zoomIdentity
                    .translate(translate[0], translate[1])
                    .scale(scale)
            );
        
        // ppdate the country data panel
        this.updateCountryDataPanel(country.properties.name, this.currentYear);
        
        // highlight the selected country
        this.mapGroup.selectAll('path.region')
            .filter(d => d.properties.name === country.properties.name)
            .style('fill', '#4F959D')
            .style('stroke', '#000')
            .style('stroke-width', 1.5);
    }
    
    resetZoom() {
        // clear the selected country
        this.selectedCountry = null;
        
        // hide the country data panel
        this.countryDataPanel.style.display = 'none';
        
        // reset the zoom
        this.svg.transition()
            .duration(750)
            .call(this.zoom.transform, d3.zoomIdentity);
        
        // reset all country colors
        this.updateMapForYear(this.currentYear);

        
    }
    
    updateCountryDataPanel(countryName, year) {
        const yearData = this.dataByYear.get(+year) || {};
        const countryData = yearData[countryName];
        
        // clear the panel content except for the close button
        while (this.countryDataPanel.childNodes.length > 1) {
            this.countryDataPanel.removeChild(this.countryDataPanel.lastChild);
        }
        
        // data for the panel 
        const header = document.createElement('h2');
        header.textContent = countryName;
        header.style.marginTop = '0';
        header.style.borderBottom = '1px solid #ccc';
        header.style.paddingBottom = '5px';
        this.countryDataPanel.appendChild(header);
        
      
        const yearHeading = document.createElement('h3');
        yearHeading.textContent = `Data for Year: ${year}`;
        this.countryDataPanel.appendChild(yearHeading);
        
      
        if (countryData) {
          
            const dataValue = document.createElement('div');
            dataValue.className = 'main-data-value';
            dataValue.style.fontSize = '24px';
            dataValue.style.fontWeight = 'bold';
            dataValue.style.color = '#333';
            dataValue.style.margin = '10px 0';
            
            const value = parseFloat(countryData[this.dataColumn]) || 0;
            dataValue.textContent = `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
            this.countryDataPanel.appendChild(dataValue);
            
            const dataLabel = document.createElement('div');
            dataLabel.textContent = this.dataLabel;
            dataLabel.style.marginBottom = '20px';
            this.countryDataPanel.appendChild(dataLabel);
            
            // other available data for this country and year
            const otherData = document.createElement('div');
            otherData.className = 'other-data';
            otherData.style.marginTop = '15px';
            
            Object.entries(countryData).forEach(([key, value]) => {
                // skip the main data column and region/year columns
                if (key !== this.dataColumn && 
                    key !== this.regionColumn && 
                    key !== this.yearColumn) {
                    
                    const dataItem = document.createElement('div');
                    dataItem.className = 'data-item';
                    dataItem.style.margin = '5px 0';
                    
                    const label = document.createElement('span');
                    label.className = 'data-label';
                    label.textContent = `${key}: `;
                    label.style.fontWeight = 'bold';
                    dataItem.appendChild(label);
                    
                    const val = document.createElement('span');
                    val.className = 'data-value';
                    
                   
                    if (typeof value === 'number') {
                        val.textContent = value.toLocaleString(undefined, { maximumFractionDigits: 2 });
                    } else {
                        val.textContent = value;
                    }
                    
                    dataItem.appendChild(val);
                    otherData.appendChild(dataItem);
                }
            });
            
            this.countryDataPanel.appendChild(otherData);
        } else {
            // no data
            const noData = document.createElement('div');
            noData.textContent = 'No data available for this country and year.';
            noData.style.fontStyle = 'italic';
            noData.style.color = '#666';
            this.countryDataPanel.appendChild(noData);
        }
        
      
        // the panel
        this.countryDataPanel.style.display = 'block';
    }
    
    
}