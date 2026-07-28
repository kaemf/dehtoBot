import axios from "axios";
import { API_URL } from "../config";

export default async function GetRolesCountHandler(): Promise<{ name: string, value: number }[] | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.get(`${API_URL}/web/getrolesgraph`, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            return [
                { name: 'Гості', value: response.data.guest },
                { name: 'Студенти', value: response.data.student },
                { name: 'Викладачі', value: response.data.teacher },
                { name: 'Адміністратори', value: response.data.admin },
                { name: 'Сапортери', value: response.data.supporter },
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