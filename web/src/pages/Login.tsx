import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../assets/login.css';
import axios from 'axios';
import CheckTokenAndGetRole from '../helpers/CheckToken';
import EventStatus, { callFailedStatus } from './admin/micro/EventStatus';
import { API_URL } from "../config";

export default function Login() {
    const [tId, setTId] = useState('');
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const errorToLogin = () => {
        setTitle('Помилка!');
        setDescription('Введіть правильні дані');
        callFailedStatus();
    }

    useEffect(() => {
        const check = async () => {
            await CheckTokenAndGetRole() && navigate('/dashboard');
        };

        check();
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const response = await axios.post(`${API_URL}/web/login`, {
                telegramId: tId,
                pass: password,
            });

            if (response.data.token) {
                console.log('Login successful');
                localStorage.setItem('token', response.data.token);
                navigate('/dashboard');
            } else errorToLogin();
        } catch (error) {
            console.error('Error logging in: ', error);
        }
    };

    return (
        <div className="login-space">
            <EventStatus title={title} description={description}/>
            <div className="login-container">
            <h2>Вхід в систему</h2>
            <form onSubmit={handleLogin}>
                <input
                    id='tId'
                    name='tId'
                    type="text"
                    placeholder="Telegram Id"
                    onChange={(e) => setTId(e.target.value)}
                    required
                />
                <input
                    id='password'
                    name='password'
                    type="password"
                    placeholder="Пароль"
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />
                <button type="submit">Увійти</button>
            </form>
            </div>
        </div>
    );
}
