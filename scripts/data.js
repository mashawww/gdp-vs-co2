
let data = await d3.csv("datasets/fulldata.csv", (d) => {
    return {
        Region: d.Region,
        year: new Date(+d.year, 0, 1), 
        population: +d.population, 
        gdp: +d.gdp, 
        gdp_per_capita: +d.gdp / +d.population,
        co2: +d["co2 (excl luc)"], 
        co2_growth_prct: +d.co2_growth_prct,
        co2_including_luc: +d.co2_including_luc,
        co2_including_luc_growth_prct: +d.co2_including_luc_growth_prct,
        co2_including_luc_per_capita: +d.co2_including_luc_per_capita,
        co2_including_luc_per_gdp: +d.co2_including_luc_per_gdp,
        co2_including_luc_per_unit_energy: +d.co2_including_luc_per_unit_energy,
        co2_per_capita: +d.co2_per_capita,
        co2_per_gdp: +d.co2_per_gdp,
        co2_per_unit_energy: +d.co2_per_unit_energy,
        methane: +d.methane,
        methane_per_capita: +d.methane_per_capita,
        nitrous_oxide: +d.nitrous_oxide,
        nitrous_oxide_per_capita: +d.nitrous_oxide_per_capita,
        cement_co2: +d.cement_co2,
        cement_co2_per_capita: +d.cement_co2_per_capita,
        coal_co2: +d.coal_co2,
        coal_co2_per_capita: +d.coal_co2_per_capita,
        flaring_co2: +d.flaring_co2,
        flaring_co2_per_capita: +d.flaring_co2_per_capita,
        gas_co2: +d.gas_co2,
        gas_co2_per_capita: +d.gas_co2_per_capita,
        land_use_change_co2: +d.land_use_change_co2,
        land_use_change_co2_per_capita: +d.land_use_change_co2_per_capita,
        oil_co2: +d.oil_co2,
        oil_co2_per_capita: +d.oil_co2_per_capita,
        temperature_change_from_ch4: +d.temperature_change_from_ch4,
        temperature_change_from_co2: +d.temperature_change_from_co2,
        temperature_change_from_ghg: +d.temperature_change_from_ghg,
        temperature_change_from_n2o: +d.temperature_change_from_n2o,
        consumption_co2: +d.consumption_co2,
        consumption_co2_per_capita: +d.consumption_co2_per_capita,
        consumption_co2_per_gdp: +d.consumption_co2_per_gdp,
        energy_per_capita: +d.energy_per_capita,
        emission: (+d.gas_co2) + (+d.oil_co2) + (+d.coal_co2),
        energy_per_gdp: +d.energy_per_gdp,
        other_industry_co2: +d.other_industry_co2,
        primary_energy_consumption: +d.primary_energy_consumption,
        ghg_excluding_lucf_per_capita: +d.ghg_excluding_lucf_per_capita,
        ghg_per_capita: +d.ghg_per_capita,
        total_ghg: +d.total_ghg,
        total_ghg_excluding_lucf: +d.total_ghg_excluding_lucf,
        trade_co2: +d.trade_co2,
        trade_co2_share: +d.trade_co2_share,
        share_global_co2_including_luc: +d.share_global_co2_including_luc       

    };
});
let recentData = data.filter(d => d.year.getFullYear() >= 1861);
let worldData = recentData.filter(d => d.Region == "World");
let worldData1850 = data.filter(d => d.year.getFullYear() === 1850);
let world1850=worldData1850.filter(d => d.Region == "World");
let worldData2021 = recentData.filter(d => d.year.getFullYear() === 2021);
let world2021=worldData2021.filter(d => d.Region == "World");
console.log(world2021);
let continents = ["Africa", "Asia", "Europe", "North America", "South America", "Australia"];
let continentData = recentData.filter(d => continents.includes(d.Region));

//Country data
let countriesData = await d3.csv("datasets/Country.csv"); 
let countryNames = countriesData.map(d => d.Country); 
let countryData = recentData.filter(d => countryNames.includes(d.Region));
//document.getElementById("output").textContent = JSON.stringify(countryData.slice(0, 5), null, 2);

let fossilFuel= countryData.map(d => [
    d.Region,
    d.gdp_per_capita,
    // per capita fossil fuel emission
    d.gas_co2_per_capita + d.oil_co2_per_capita + d.coal_co2_per_capita,     
    d.population/1000000,   // in billions
    d.year.getFullYear()
]);



//INCOME
let incomeData = data.filter(d => (d.Region.includes("income")) && (d.year.getFullYear() == 2021));
let totalPopulation = d3.sum(incomeData, d => d.population);

for (let d in incomeData){ // for foreign table access
    if (incomeData[d].Region.includes("High")){
        incomeData[d].Region = "H"}
    else if(incomeData[d].Region.includes("Low-")){
        incomeData[d].Region = "L"}
    else if(incomeData[d].Region.includes("Lower")){
        incomeData[d].Region = "LM"}
    else if(incomeData[d].Region.includes("Upper")){
        incomeData[d].Region = "UM"}
}
incomeData = incomeData.map(d => ({
    category: d.Region,
    shareco2: +d.share_global_co2_including_luc,
    sharePop: +(d.population / totalPopulation) * 100,
}));


// map
let mapData = countryData.map(d => ({
    Region: d.Region,
    year: d.year,
    co2_including_luc: +d.co2_including_luc,
    population: +d.population/1000000, // in millions
    gdp: d.gdp/1000000000, // in billions
    emission: d.emission
    
  }));

// BUTTERFLY
let butterfly = data.filter(d =>(d.year.getFullYear() == 2018))
    .filter(d => countryNames.includes(d.Region))

export { data, recentData, worldData, continentData, fossilFuel, countriesData, countryData, butterfly, incomeData, mapData,world1850,world2021};
