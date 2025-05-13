import React, { lazy, Suspense } from "react";
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from "chart.js";
import { radarChartOptions } from "../services/radarChartService";
import { ChartData } from 'chart.js';
import LazyLoadFallback from './common/LazyLoadFallback';

// Register necessary components
ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

// Lazy load the Radar component
const Radar = lazy(() => import('react-chartjs-2').then(mod => ({ default: mod.Radar })));

interface RadarChartProps {
    data: ChartData<'radar'>;
    options?: any;
}

const RadarChart: React.FC<RadarChartProps> = ({ data, options = radarChartOptions }) => {
    return (
        <Suspense fallback={<LazyLoadFallback />}>
            <Radar data={data} options={options} />
        </Suspense>
    );
};

export default RadarChart;