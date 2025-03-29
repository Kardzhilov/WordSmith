import { Character } from "../types/Character";
import { ChartData, ChartOptions } from "chart.js";

const statRanges = {
    maxHealth: { min: 0, max: 130 },
    defense: { min: 30, max: 300 },
    regenerationRate: { min: 0, max: 70 },
    maxStamina: { min: 3, max: 130 },
    speed: { min: 0, max: 55 }
};

const statTitles = {
    maxHealth: "Health",
    defense: "Defense",
    regenerationRate: "Regeneration",
    maxStamina: "Stamina",
    speed: "Speed"
};

const getGradientColor = (value: number, min: number, max: number): string => {
    const ratio = (value - min) / (max - min);
    const hue = (1 - ratio) * 240; // Violet to red
    return `hsl(${hue}, 100%, 50%)`;
};

export const createRadarChartData = (character: Character): ChartData => {
    const data = [
        character.maxHealth,
        character.defense,
        character.regenerationRate,
        character.maxStamina,
        character.speed
    ];

    const backgroundColor = "rgba(34, 202, 236, 0.2)"; // Transparent blue

    return {
        labels: Object.values(statTitles),
        datasets: [
            {
                
                label: character.name,
                data,
                backgroundColor, // Set the background color to transparent blue
                borderColor: backgroundColor,
                borderWidth: 4
            }
        ]
    };
};

export const radarChartOptions: ChartOptions = {
    scales: {
        r: {
            angleLines: {
                display: true
            },
            suggestedMin: 0,
            suggestedMax: 100,
            ticks: {
                display: false, // Hide the ticks
            },
            pointLabels: {
                font: {
                    size: 16, // Increase font size
                },
                color: "black", // Set text color
                callback: (label) => `${label}`, // Display the label at the tips
            },
        },
    },
};