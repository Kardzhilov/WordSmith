import { Character } from "../types/Character";

// Create radar chart data from character stats
export const createRadarChartData = (character: Character): { 
  labels: string[]; 
  datasets: { 
    label: string; 
    data: number[]; 
    backgroundColor: string; 
    borderColor: string; 
    borderWidth: number; 
  }[] 
} => {
    // Extract stat values, handling undefined values
    const health = character.maxHealth || 0;
    const defense = character.defense || 0;
    const regeneration = character.regenerationRate || 0;
    const stamina = character.maxStamina || 0;
    const speed = character.speed || 0;

    // Calculate overall color for chart based on average stat health
    const avgNormalized = [
        normalizeValue(health, 0, 200),
        normalizeValue(defense, 0, 30),
        normalizeValue(regeneration, 0, 20),
        normalizeValue(stamina, 0, 200),
        normalizeValue(speed, 0, 30)
    ].reduce((sum, val) => sum + val, 0) / 5;

    // Create gradient color based on overall stats
    const backgroundColor = `rgba(${Math.floor(255 * (1 - avgNormalized))}, ${Math.floor(255 * avgNormalized)}, 0, 0.2)`;
    const borderColor = `rgba(${Math.floor(255 * (1 - avgNormalized))}, ${Math.floor(255 * avgNormalized)}, 0, 1)`;

    return {
        labels: ['Health', 'Defense', 'Regeneration', 'Stamina', 'Speed'],
        datasets: [
            {
                label: 'Character Stats',
                data: [health, defense, regeneration, stamina, speed],
                backgroundColor,
                borderColor,
                borderWidth: 1
            }
        ]
    };
};

// Function to normalize a value to be between 0 and 1
const normalizeValue = (value: number, min: number, max: number): number => {
    if (value < min) return 0;
    if (value > max) return 1;
    return (value - min) / (max - min);
};

// Radar chart configuration options
export const radarChartOptions = {
    scales: {
        r: {
            angleLines: {
                display: true
            },
            suggestedMin: 0,
            suggestedMax: 100,
            ticks: {
                stepSize: 20
            }
        }
    }
};