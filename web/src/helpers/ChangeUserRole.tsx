import axios from "axios";
import { API_URL } from "../config";

export default async function ChangeUserRole(id: string, role: string): Promise<any | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.post(
            `${API_URL}/web/changerole`,
            { id, role },
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        console.log(response);

        if (response.data.status === 'success') {
            return true;
        } 
        else if (response.data.status === 'failed') {
            console.log(response.data.message);
            return false;
        }
        else {
            localStorage.removeItem('token');
            return false;
        }
    } catch (error) {
        console.error('Error verifying token', error);
        localStorage.removeItem('token');
        return false;
    }
}