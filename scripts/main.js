




function getRandomRGB() {
    let r = Math.floor(Math.random() * 256); 
    let g = Math.floor(Math.random() * 256);
    let b = Math.floor(Math.random() * 256);
    return `rgb(${r}, ${g}, ${b})`;
}
//-----------MAP----------------------
import { fossilFuel } from "./data.js";
import { countryData } from "./data.js";
import { mapData } from "./data.js";
import Map from './charts/map.js';

const container = document.querySelector(".map-container");
const map = new Map(container);


const topojsonData = await d3.json("./data/countries-110m.topo.json");
map.loadData(topojsonData);
updateMapData("co2_including_luc", "CO2 emissions (incl. land use change)");

// dropdown
dataSelector.addEventListener('change', (event) => {
    const dataColumn = event.target.value;
    let dataLabel;
    
    
    switch(dataColumn) {
        case 'co2_including_luc':
            dataLabel = 'CO2 emissions (incl. land use change)';
            break;
        case 'emission':
            dataLabel = 'Emissions';
            break;
        case 'population':
            dataLabel = 'Population';
            break;
        case 'gdp':
            dataLabel = 'GDP ($ per capita)';
            break;
        default:
            dataLabel = '';
    }
    console.log(dataColumn, dataLabel)
    updateMapData(dataColumn, dataLabel);
});

function updateMapData(dataColumn, dataLabel) {
  
    const oldControls = document.querySelectorAll('.map-controls');
    oldControls.forEach(control => control.remove());
    
    let dataConfig = {
        yearColumn: 'year',
        regionColumn: 'Region',
        dataColumn: dataColumn,
        dataLabel: dataLabel || 'Value', 
        startYear: 1861,
        endYear: 2021,
        colorRange: ["#FFA500", "#FF4500", "#8B0000"]  // default color range
    };

    
    // specific scales and car based on data 
    if (dataColumn === 'co2_including_luc') {
        dataConfig.dataLabel = 'CO2 emissions (in million tonnes - incl. land use change)';
        dataConfig.colorRange = ["#FFA500", "#FF4500", "#8B0000"];
        dataConfig.useThresholdScale = true;
        dataConfig.thresholdDomain = [ 10, 30,100, 300, 1000, 3000, 10000];
        dataConfig.thresholdRange = ["#FFFAE8", "#FFE6C0", "#FFCF92", "#FFB765", "#FFA23C", "#D98A2E", "#8D4216", "#701A0A"];
    } else if (dataColumn === 'gdp') {
        dataConfig.dataLabel = 'GDP (in billions USD - 2011 prices)';
        dataConfig.colorRange = ["#c8efb3", "#72d88f", "#2496b9"];
        dataConfig.useThresholdScale = true;
        dataConfig.thresholdDomain = [20, 50, 100, 500, 1000, 2000, 5000, 10000];
        dataConfig.thresholdRange = ["#F0F9EB", "#D8F3CD", "#C0EBA7", "#96E072", "#7AD98A", "#52C5A6", "#2496B9", "#1B6EA3"];
    } else if (dataColumn === 'population') {
        dataConfig.dataLabel =  'Population (in millions)';
        dataConfig.colorRange = ["#ece2f0", "#a6bddb", "#1c9099"];
        dataConfig.useThresholdScale = true;
        dataConfig.thresholdDomain = [5, 25,50,100,1000, 1500];
        dataConfig.thresholdRange = ["#ECE2F0", "#DCD7EB", "#C1C6E0", "#9FB3D4", "#72A2C7", "#3C92AD", "#1C9099"];
    } else if (dataColumn === 'emission') {
        dataConfig.dataLabel = 'Fossil fuel emissions (in million tonnes)';
        dataConfig.colorRange = ["#ece2f0", "#a6bddb", "#1c9099"];
        dataConfig.useThresholdScale = true;
        dataConfig.thresholdDomain = [ 10, 30,100, 300, 1000, 3000, 10000];
        dataConfig.thresholdRange = ["#ECE2F0", "#DBD8EA", "#C0C6E0", "#A6BDDB", "#87B1D5", "#67A9CF", "#4E9CB8", "#1C9099"];
    }
    
   
    map.setupTimeLapseAnimation(container, mapData, dataConfig);
}



//--------------------------------
//StackedAreaChart
import StackedAreaChart from './charts/StackedAreaChart.js';
import { worldData } from "./data.js";

const chartContainer = document.querySelector(".chart-container"); 
const stackedChart = new StackedAreaChart(chartContainer, 800, 400, { top: 50, right: 50, bottom: 50, left: 100 });
stackedChart.render(worldData).setLabels("Year", "CO₂ Emissions");


//________________________________________
// BUBBLE AND BARCHART
import BubbleChart from './charts/BUBBLE_COMPLEX/BubbleChart.js';
let IncomeClassification = await d3.csv("datasets/2018incomeLevel.csv");

// year filter
let year = 2018
let bubbleData = fossilFuel.filter(d => d[4] == year).map(d => d.slice(0, -1))
// Create a lookup map for faster access to income categories
const incomeLevelMap = {};
IncomeClassification.forEach(item => {
  if (item.country && item.category) {
    incomeLevelMap[item.country] = item.category;
  }
});

// Color the bubble data before rendering
const coloredBubbleData = bubbleData.map(d => {
  const countryName = d[0]; // First element is country name
  const category = incomeLevelMap[countryName] || null;
  
  let color = "black"; // Default gray color for unknown categories
  
  if (category === "H") color = "blue";      // High income
  else if (category === "L") color = "red";  // Low income
  else if (category === "UM") color = "orange"; // Upper middle income
  else if (category === "LM") color = "yellow"; // Lower middle income
  
  // Return the original data with color added at the 5th position
  return [d[0], d[1], d[2], d[3], color];
});
              
// CHART
const bubblechart = new BubbleChart("div#bubble", 900, 400, [40,45,45,70]).setLabels("Per capita GDP in USD (in 2011 prices)", "Per capita CO2 from fossil fuel (tonnes/person)")
bubblechart.render(coloredBubbleData)//.setupBrush();
bubblechart.setTitle("Per capita GDP vs Per capita Fossil Fuel Emission for 2018")


//rightBarchart.setBarClick(filterCountry).setBarHover(highlight).setBarOut(undoHighlight);

//________________________________________
// BUTTERFLY COMPLEX

import { butterfly } from "./data.js";
import Butterfly from "./charts/BUTTERFLY_COMPLEX/butterfly.js";
import LineChart from './charts/BUTTERFLY_COMPLEX/LineChart.js';



let incomeColor = {"H":"blue", "L":"red", "UM":"orange", "LM": "yellow"}

// top 10 emitting countries
let butterflyData = butterfly.map(d => {
  return {
      country: d.Region,
      co2: d.co2,
      color: null,   // coloring
      gdp: d.gdp/1000000000
  };
}).sort((a, b) => b.co2 - a.co2).slice(0,11)

for (let data of butterflyData){
    // Find the matching country in IncomeClassification
    const matchingCountry = IncomeClassification.find(d => d.country === data.country);
    
    if (matchingCountry) {
        // Assign color based on income category
        data.color = incomeColor[matchingCountry.category] || null;
    }
}

// BUTTERFLYCHART
const butterflyChart = new Butterfly("div#wingLeft", "div#wingRight")
butterflyChart.render(butterflyData).setCountryLabel("#countryLabels", butterflyData)

// INTERACTION - butterfly.onclick -> linechart
let filterCountry = (event, datum) => {
  let country = datum.country
  let filterData = countryData.filter(d => (d.Region == country) && (d.co2>0) && (d.gdp>0)) // co2/gdp>0
  let dataCountry = filterData.map(d => {
      return {
          country: d.Region,
          year: d.year.getFullYear(),
          co2: d.co2,
          gdp_value: d.gdp/1000000000
      };
    })

    // LINECHART
    let linechart = new LineChart("div#linechart-container", 600, 400, [50, 50, 75, 65]); // [top, bottom, left, right]
    linechart.render(dataCountry)
      .setLabels("Years", "GDP (Billions of US $)","Co2(million tonnes)")
      .setTitle(`Trend of GDP and CO2 in ${country}`);
}

butterflyChart.setBarClick(filterCountry)

//_________________________________________________________________
// WELCOME TO INCOME COMPLEX

//SCATTERPLOT
import Scatterplot from "./charts/scatterPlot.js";

// data fetching
let scatterData = butterfly.map(d => {
    return {
        country: d.Region,
        co2: d.co2,
        gdp: d.gdp/1000000000
    }
});
// data for sizing bubble - optional

let scatterSize = butterfly.map(d=>{
return{
    country: d.Region,
    population: d.population/1000000
}
})
// data for defining x and y axis
let gdpOrder = scatterData.sort((a, b) => a.gdp - b.gdp).map(d=>d.country)  // x in order of increasing GDP
let co2Order = scatterData.sort((a, b) => a.co2 - b.co2).map(d=>d.country)  // y in order of increasing co2

// NOTE: DEFINE CONTAINERS!!!

//scatterplot
// let scatterplot = new Scatterplot("div#scatter", 800, 400, [50, 25, 50, 50])
// scatterplot.render(gdpOrder, co2Order, IncomeClassification)
// scatterplot.setLabels("Countries in order of increasing GDP ->", "Countries in order of increasing Co2 emission ->")
// scatterplot.setTitle("Emission and GDP ranking of countries in 2018")
// scatterplot.createLegend()

// low income 
// let Lscatter = new Scatterplot("div#scatter", 800, 400, [50, 25, 50, 50])
// Lscatter.render(gdpOrder, co2Order, IncomeClassification)
// Lscatter.setLabels("Countries in order of increasing GDP ->", "Countries in order of increasing Co2 emission ->")
// Lscatter.setTitle("Emission and GDP ranking of countries in 2018")
// Lscatter.createLegend()
// Lscatter.highlightDots(["L"])

// high income
// let Hscatter = new Scatterplot("div#scatter", 800, 400, [50, 25, 50, 50])
// Hscatter.render(gdpOrder, co2Order, IncomeClassification)
// Hscatter.setLabels("Countries in order of increasing GDP ->", "Countries in order of increasing Co2 emission ->")
// Hscatter.setTitle("Emission and GDP ranking of countries in 2018")
// Hscatter.createLegend()
// Hscatter.highlightDots(["H"])

// high income bubble
// let HBubbleScatter = new Scatterplot("div#scatter", 800, 400, [50, 25, 50, 50])
// HBubbleScatter.render(gdpOrder, co2Order, IncomeClassification, scatterSize)
// HBubbleScatter.setLabels("Countries in order of increasing GDP ->", "Countries in order of increasing Co2 emission ->")
// HBubbleScatter.setTitle("Emission and GDP ranking of countries in 2018")
// HBubbleScatter.createLegend()
// HBubbleScatter.highlightDots(["H"])

// INTERACTION - scatter.onchover -> highlight bars and vis-a-vis
let highlight = (e,d)=>{
    let category = d.category;
    stacked.highlightBars([category]);
    scatter.highlightDots([category]);
}
let rmvHighlight = ()=>{
    stacked.undoHighlight();
    scatter.undoHighlight();
}

// final bidirectional scatterplot
let scatter = new Scatterplot("div#scatter", 800, 350, [50, 25, 50, 50])
scatter.render(gdpOrder, co2Order, IncomeClassification, scatterSize)
scatter.setDotHover(highlight).setDotOut(rmvHighlight)
scatter.setLabels("Countries in order of increasing GDP ->", "Countries in order of increasing Co2 emission ->", "Population", "(in billions)")
scatter.setTitle("Emission and GDP ranking of countries in 2018")
scatter.createLegend()

// STACKEDBAR
import { incomeData } from './data.js';
import StackedBar from "./charts/INCOME_COMPLEX/StackedBar.js";

// fetching data
let popData = incomeData.map(d => {// for bar1
    return{
      category: d.category,
      value: parseFloat(d.sharePop.toFixed(1))
}})
let co2Data = incomeData.map(d => {// for bar2
return{
    category: d.category,
    value: parseFloat(d.shareco2.toFixed(1))
}})

let stacked = new StackedBar("#stackedbar")
stacked.renderBar1(popData, "Share of Population by Income Group")
stacked.renderBar2(co2Data, "Share of Co2 emission by Income Group")
stacked.createLegend()
stacked.setBarHover(highlight).setBarOut(rmvHighlight) 



//________________________________________
// ComboChart 
import ComboChart from './charts/combochart.js';
// import GDP and year columns from worlddata.csv 

let data = await d3.csv("datasets/worlddata.csv", (d) => ({
    gdp_change: +d.GDP_Growth,  
    year: +d.year,
    co2_growth: +d.co2_growth_prct,
    gdp_value: d.GDP_Value,
    co2: +d.co2_including_luc

}));
    
// Filter worlddata.csv to include only years 1960 and late//ComboChart
let recentData = data.filter(d => d.year >= 1960);
const cont = document.querySelector(".barchart-container"); 
const combochart = new ComboChart(cont, 800, 500, [50, 50, 60, 50]); // [top, bottom, left, right]
combochart.render(recentData).setLabels("Years", "GDP Annual Growth %","Co2 (Excl LUC) Annual Growth %"); 



//_______________________________________
// LANDING PAGE

document.addEventListener('DOMContentLoaded', function() {
    // Initialize the circle click event
    document.getElementById('circleContainer').addEventListener('click', function(e) {
        // Get the circle position for the animation
        const circle = document.querySelector('.circle');
        const rect = circle.getBoundingClientRect();
        const expandingCircle = document.getElementById('expandingCircle');
        
        // Position the expanding circle at the original circle's position
        expandingCircle.style.top = (rect.top + rect.height/2) + 'px';
        expandingCircle.style.left = (rect.left + rect.width/2) + 'px';
        
        // Start the expansion animation
        expandingCircle.style.display = 'block';
        setTimeout(function() {
            expandingCircle.classList.add('expand');
        }, 10);
        
        // Hide the original homepage
        document.getElementById('homepage').style.opacity = 0;
        
        // Show the charts after the animation completes
        setTimeout(function() {
            document.getElementById('homepage').style.display = 'none';
            document.getElementById('visualizationContent').style.display = 'block';
            document.getElementById('backButton').style.display = 'block';
            
            // After a slight delay, scroll to the top to ensure proper viewing
            window.scrollTo(0, 0);
        }, 900);
    });
    
    
});
import DonutChart from './charts/donutchart.js';
import { world1850 } from "./data.js";
import { world2021 } from "./data.js";
// For 1850 Chart
const chartContainer1 = document.querySelector(".donutchart1-container");
const donutChart1 = new DonutChart(chartContainer1, 600, 400, { top: 50, right: 50, bottom: 50, left: 100 });
donutChart1.render(world1850);

//Donut chart for 2021
const chartContainer2 = document.querySelector(".donutchart2-container");
const donutChart = new DonutChart(chartContainer2, 800, 600, { top: 50, right: 50, bottom: 50, left: 30 });
donutChart.render(world2021);



// scrolling through scatterplots of diff income groups
let currentStep = 0;  
const totalSteps = 4;



window.updateScatter = function (stepChange) {
    currentStep += stepChange;
    if (currentStep < 0) currentStep = 0;
    if (currentStep >= totalSteps) currentStep = totalSteps - 1;
    document.getElementById("description").innerText = "";
    let scatterContainer = document.getElementById("scatter-container");
    
    scatterContainer.innerHTML = "";
    
    let scatterplot = new Scatterplot("#scatter-container", 800, 400, [50, 25, 50, 50]);
    scatterplot.render(gdpOrder, co2Order, IncomeClassification);
    scatterplot.setLabels("Countries in order of increasing GDP ->", "Countries in order of increasing Co2 emission ->");
    scatterplot.setTitle("Emission and GDP ranking of countries in 2018");
    scatterplot.createLegend();
 

    // ppdate scatterplot based on current step
    switch (currentStep) {
        case 0:
            scatterplot.render(gdpOrder, co2Order, IncomeClassification);
            document.getElementById("description").innerText = "The World Bank Group classifies economies into four income groups: low, lower-middle, upper-middle, and high. This raises an important question - are the world's largest economies also the highest carbon emitters? This visualization provides strong evidence that countries with higher GDP tend to produce more emissions, and vice versa";
            break;
        case 1:
            scatterplot.render(gdpOrder, co2Order, IncomeClassification);
            scatterplot.highlightDots(["L"]);
            document.getElementById("description").innerText = "Let’s start by looking at low-income countries. It can be observed that their emission ranks tend to fall in the medium to low range.";
            break;
        case 2:
            scatterplot.render(gdpOrder, co2Order, IncomeClassification);
            scatterplot.highlightDots(["H"]);
            document.getElementById("description").innerText = "When examining high-income countries, no distinct conclusion can be drawn that differs from the general trend observed across all income groups."
            break;
        case 3:
            scatterplot.render(gdpOrder, co2Order, IncomeClassification, scatterSize);
            scatterplot.highlightDots(["H"]);
            document.getElementById("description").innerText = "While no distinct pattern emerges among high-income countries, we can observe that nations with larger populations tend to have higher GDP and higher emissions.Population size does play a key role in increasing emissions."
            break;
    }

    // show/hide buttons 
    document.getElementById("prevButton").style.display = (currentStep === 0) ? "none" : "block";
    document.getElementById("nextButton").style.display = (currentStep === totalSteps - 1) ? "none" : "block";
};


    if (currentStep == 0) {
        updateScatter(0);

};
