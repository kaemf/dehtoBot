import axios from "axios";
import { API_URL } from "../config";

export default async function GetAllTeachers(): Promise<any | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.get(`${API_URL}/web/getallteachers`, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            return response.data.user;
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