import React from 'react';
import { Box, TextField, Button, Modal, Select, MenuItem, FormControl, InputLabel, Typography } from '@mui/material';
import currenciesData from '../../../data/currencies.json';

interface CurrencyModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirmTransaction: (amount: number, currency: string, type: 'add' | 'spend') => void;
    currencyAmount: string;
    setCurrencyAmount: (amount: string) => void;
    transactionType: 'add' | 'spend';
    setTransactionType: (type: 'add' | 'spend') => void;
    selectedCurrency: string;
    setSelectedCurrency: (currency: string) => void;
    confirmButtonError: string | null;
}

const CurrencyModal: React.FC<CurrencyModalProps> = ({
    isOpen,
    onClose,
    onConfirmTransaction,
    currencyAmount,
    setCurrencyAmount,
    transactionType,
    setTransactionType,
    selectedCurrency,
    setSelectedCurrency,
    confirmButtonError
}) => {
    const modalStyle = {
        position: 'absolute' as 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 400,
        bgcolor: 'background.paper',
        border: '2px solid var(--ws-border-strong)',
        boxShadow: 24,
        p: 4,
    };

    const handleConfirm = () => {
        const amount = parseFloat(currencyAmount);
        onConfirmTransaction(amount, selectedCurrency, transactionType);
    };

    return (
        <Modal
            open={isOpen}
            onClose={onClose}
            aria-labelledby="currency-modal-title"
        >
            <Box sx={modalStyle}> 
                <Typography id="currency-modal-title" variant="h6" component="h2" sx={{ mb: 2 }}>
                    Manage Currency
                </Typography>

                <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel id="transaction-type-label">Transaction Type</InputLabel>
                    <Select
                        labelId="transaction-type-label"
                        value={transactionType}
                        label="Transaction Type"
                        onChange={(e) => setTransactionType(e.target.value as 'add' | 'spend')}
                    >
                        <MenuItem value="add">Add</MenuItem>
                        <MenuItem value="spend">Spend</MenuItem>
                    </Select>
                </FormControl>

                <FormControl fullWidth sx={{ mb: 2 }}>
                    <InputLabel id="currency-type-label">Currency</InputLabel>
                    <Select
                        labelId="currency-type-label"
                        value={selectedCurrency}
                        label="Currency"
                        onChange={(e) => setSelectedCurrency(e.target.value as string)}
                    >
                        <MenuItem value={currenciesData.baseCurrency}>{currenciesData.baseCurrency}</MenuItem>
                        {currenciesData.exchangeCurrencies.map(c => (
                            <MenuItem key={c.id} value={c.id}>{c.name} ({c.symbol})</MenuItem>
                        ))}
                    </Select>
                </FormControl>

                <TextField
                    label="Amount"
                    type="number"
                    value={currencyAmount}
                    onChange={(e) => setCurrencyAmount(e.target.value)}
                    InputProps={{ inputProps: { step: "any", min: "0" } }}
                    fullWidth
                    sx={{ mb: 2 }}
                />

                {selectedCurrency !== currenciesData.baseCurrency && (
                    <Typography variant="body2" sx={{ mb: 2, fontStyle: 'italic' }}>
                        Equivalent to: {((parseFloat(currencyAmount) || 0) * (currenciesData.exchangeCurrencies.find(c => c.id === selectedCurrency)?.rateToCredit || 0)).toFixed(2)} {currenciesData.baseCurrency}
                    </Typography>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
                    <Button onClick={onClose} sx={{ mr: 2 }}>Cancel</Button>
                    <Button 
                        onClick={handleConfirm} 
                        variant="contained" 
                        color={confirmButtonError ? 'error' : 'primary'}
                    >
                        {confirmButtonError || 'Confirm'}
                    </Button>
                </Box>
            </Box>
        </Modal>
    );
};

export default CurrencyModal;
