import React from 'react';
import { Box, Paper, Typography, Button } from '@mui/material';
import { RiBankFill } from 'react-icons/ri';
import { Character } from '../../../types/Character';
import currenciesData from '../../../data/currencies.json';

interface CurrencySectionProps {
    character: Character;
    onManageCurrency: () => void;
}

const CurrencySection: React.FC<CurrencySectionProps> = ({ character, onManageCurrency }) => {
    return (
        <Paper elevation={3} sx={{ p: 2, mb: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
                    <RiBankFill style={{ marginRight: '8px' }} />
                    {currenciesData.baseCurrency}: {character.credits?.toFixed(2) || '0.00'}
                </Typography>
                <Button variant="outlined" onClick={onManageCurrency}>
                    Manage Currency
                </Button>
            </Box>
            <Typography variant="subtitle1" sx={{ mb: 1, color: 'text.secondary' }}>Exchange Values:</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                {currenciesData.exchangeCurrencies.map(currency => {
                    const amountInOtherCurrency = (character.credits || 0) / currency.rateToCredit;
                    return (
                        <Typography key={currency.id} variant="body2" sx={{ color: 'text.secondary' }}>
                            {currency.name} ({currency.symbol}): {amountInOtherCurrency.toFixed(2)}
                        </Typography>
                    );
                })}
            </Box>
        </Paper>
    );
};

export default CurrencySection;
