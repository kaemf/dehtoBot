import axios from "axios";
import { API_URL } from "../config";

export default async function GetDeTaskAndSupportCountHandler(): Promise<{ name: string, value: number }[] | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.get(`${API_URL}/web/getdetaskgraph`, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            return [
                { name: 'деТаски', value: response.data.deTask },
                { name: 'Сапорт канали', value: response.data.support },
            ]
        } else {
            localStorage.removeItem('token');
            return false;
        }
    } catch (error) {
        console.error('Error verifying token', error);
        localStorage.removeItem('token');
        return false;
    }
}