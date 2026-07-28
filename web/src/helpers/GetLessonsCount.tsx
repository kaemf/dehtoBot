import axios from "axios";
import { API_URL } from "../config";

export default async function GetLessonsCountHandler(): Promise<{ name: string, value: number }[] | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.get(`${API_URL}/web/getlessonsgraph`, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            return [
                { name: 'Класичні Індивідуальні', value: response.data.classic },
                { name: 'Пробні Індивідуальні', value: response.data.trial },
                { name: 'Клубні', value: response.data.clubs },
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