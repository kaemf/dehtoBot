import axios from "axios";
import { API_URL } from "../config";

export default async function TeachersStudents(id: string): Promise<any | false> {
    const token = localStorage.getItem('token') || false;

    try {
        if (!token) {
            console.log('No token found');
            return false;
        }

        const response = await axios.post(`${API_URL}/web/teachersstudents`,
            {id}, {
            headers: {
                Authorization: `Bearer ${token}`,
            }
        });

        if (response.data.status === 'success') {
            return response.data.users;
        } 
        else if (response.data.status === 'failed') {
            return false;
            console.log(response.data.message);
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