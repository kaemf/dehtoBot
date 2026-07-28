import axios from "axios";
import { API_URL } from "../config";

export async function CheckTokenHandler(token: string) {
    try {
        if (!token) {
            console.log('No token found.');
            return false;
        }

        const response = await axios.get(`${API_URL}/web/verify`, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            console.log('Token Valid.');
            return response.data.role;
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

export default function CheckTokenAndGetRole(){
    return CheckTokenHandler(localStorage.getItem('token') || '');
}