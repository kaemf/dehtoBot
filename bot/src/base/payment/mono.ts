import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

export default class Monobank{
    private MONOBANK_API_TOKEN = process.env.MONOBANK_API_TOKEN;
    private MONOBANK_API_URL = process.env.MONOBANK_API_URL;

    async createMonobankInvoice(description: string, price: number, reference: { typeOfLessons: string, countOfLessons: number, idUser: number }) {
        const invoiceData = {
            amount: price * 100,
            ccy: 980,
            merchantPaymInfo: {
                reference: `${reference.typeOfLessons}|${reference.countOfLessons}|${reference.idUser}`,
                destination: description,
            },
            validity: 3600
        };

        try {
            const response = await axios.post(`${this.MONOBANK_API_URL}/create`, invoiceData, {
                headers: {
                    'X-Token': this.MONOBANK_API_TOKEN,
                    'Content-Type': 'application/json',
                },
            });

            return {
                status: response.data.status,
                invoiceId: response.data.invoiceId,
                pageUrl: response.data.pageUrl,
            };
        } catch (error: any) {
            console.error('Error creating invoice:', error.response?.data || error.message);
            throw error;
        }
    }

    async checkInvoiceStatus(invoiceId: string) {
        try {
            const response = await axios.get(`${this.MONOBANK_API_URL}/status?invoiceId=${invoiceId}`, {
                headers: {
                    'X-Token': this.MONOBANK_API_TOKEN,
                }
            });

            return response.data;
        } catch (error: any) {
            if (error.response.status === 404) {
                console.log('Invoice not found');
                return null;
            }
            
            console.error('Error checking invoice status:', error.response?.data || error.message);

            throw error;
        }
    }
}