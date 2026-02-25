import React from "react";
import { Box, LinearProgress, Typography } from "@mui/material";

type StatusBarProps = {
    type: "health" | "stamina";
    toggleInput?: () => void; // Make toggleInput optional
    current: number;
    max: number;
};

const Statusbar = ({ type, toggleInput, current, max }: StatusBarProps) => {

    const getBarColor = (current: number, max: number) => {
        const percentage = current / max;
        let startColor, endColor;

        if (type === 'health') {
            startColor = { r: 0, g: 255, b: 0 }; // Green
            endColor = { r: 255, g: 0, b: 0 }; // Red
        } else {
            startColor = { r: 255, g: 255, b: 0 }; // Yellow
            endColor = { r: 255, g: 0, b: 0 }; // Red
        }

        const r = Math.round(startColor.r + (endColor.r - startColor.r) * (1 - percentage));
        const g = Math.round(startColor.g + (endColor.g - startColor.g) * (1 - percentage));
        const b = Math.round(startColor.b + (endColor.b - startColor.b) * (1 - percentage));

        return `rgb(${r},${g},${b})`;
    };

    const label = type === 'health' ? 'Health' : 'Stamina';

    return(
        <Box 
            sx={{ 
                position: "relative", 
                cursor: toggleInput ? "pointer" : "default",
                maxWidth: '300px',   
                m: 'auto', 
                }}
            role={toggleInput ? 'button' : undefined}
            tabIndex={toggleInput ? 0 : undefined}
            aria-label={toggleInput ? `Edit ${label}: ${current} of ${max}` : undefined}
            onClick={toggleInput || (() => {})}
            onKeyDown={toggleInput ? (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleInput(); } } : undefined}
        >
            <LinearProgress 
                sx={{ 
                    height: '30px', 
                    borderRadius: '15px', 
                    backgroundColor: 'var(--ws-health-bar-bg)',
                    '& .MuiLinearProgress-bar': {
                        backgroundColor: getBarColor(current, max),
                        borderRadius: '15px',
                    },
                }}
                variant="determinate"
                value={current / max * 100}
                aria-label={`${label}: ${current} of ${max}`}
                aria-valuenow={current}
                aria-valuemin={0}
                aria-valuemax={max}
            />
            <Typography
            sx={{
                position: "absolute",
                color: 'var(--ws-text-primary)',
                top: "-0%",
                left: "50%",
                transform: "translateX(-50%)",
                height: "30px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}>
                {current} / {max}
            </Typography>
        </Box>
    );
}

export default Statusbar;