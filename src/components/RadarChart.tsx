import React from "react";
import { Radar } from "react-chartjs-2";
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from "chart.js";
import { radarChartOptions } from "../services/radarChartService";
import { ChartData } from 'chart.js';

// Register necessary components
ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

interface RadarChartProps {
    data: {
        labels: string[];
        datasets: {
            label: string;
            data: number[];
            backgroundColor: string;
            borderColor: string;
            borderWidth: number;
        }[];
    };
}

const RadarChart: React.FC<RadarChartProps> = ({ data }) => {
    // Explicitly type the data as ChartData<'radar'>
    const chartData: ChartData<'radar'> = {
        labels: data.labels,
        datasets: data.datasets
    };

    // Use type assertion to bypass type checking for options
    const baseOptions = {
        ...radarChartOptions,
        plugins: {
            legend: { display: false }
        }
    };

    // Use the 'as any' type assertion to work around type compatibility issues
    return <Radar data={chartData} options={baseOptions as any} />;
};

export default RadarChart;