import React from "react";
import { Radar } from "react-chartjs-2";
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from "chart.js";
import { Character } from "../types/Character";
import { createRadarChartData, radarChartOptions } from "../services/radarChartService";

// Register necessary components
ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

type RadarChartProps = {
    character: Character;
};

const RadarChart: React.FC<RadarChartProps> = ({ character }) => {
    const data = createRadarChartData(character);

    return <Radar data={data} options={{ ...radarChartOptions, plugins: { legend: { display: false } } }} />;
};

export default RadarChart;