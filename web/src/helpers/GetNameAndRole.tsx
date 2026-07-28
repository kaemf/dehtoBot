import axios from "axios";
import { API_URL } from "../config";

export default async function GetNameAndRoleHandler(): Promise<{ name: string, role: string } | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.get(`${API_URL}/web/getme`, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            return { name: response.data.name, role: response.data.role };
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