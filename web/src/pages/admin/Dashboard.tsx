import { useEffect, useState } from 'react';
import '../../assets/adminDashboard.css';
import AddMenu from './micro/AddMenu';
import DashboardHeader from './micro/DashboardHeader';
import { useNavigate } from 'react-router-dom';
import GetNameAndRoleHandler from '../../helpers/GetNameAndRole';
import GetLessonsCountHandler from '../../helpers/GetLessonsCount';
import Graph from './micro/Graph';
import GetRolesCountHandler from '../../helpers/GetRolesCount';
import GetDeTaskAndSupportCountHandler from '../../helpers/GetDeTaskAndSupportCount';
import Modal from './micro/Modal';

export default function AdminDashboard() {
  const [name, setName] = useState('User');
  const [role, setRole] = useState('user');
  const [lessonsCount, setLessonsCount] = useState([
    { name: 'Класичні Індивідуальні', value: 0 },
    { name: 'Пробні Індивідуальні', value: 0 },
    { name: 'Клубні', value: 0 }
  ]);
  const [users, setUsers] = useState([
    { name: 'Гості', value: 0 },
    { name: 'Студенти', value: 0 },
    { name: 'Викладачі', value: 0 },
    { name: 'Адміністратори', value: 0 },
    { name: 'Сапортери', value: 0 },
  ]);
  const [deTaskCountAndSupportChannelsCount, setTaskCountAndSupportChannelsCount] = useState([
    { name: 'деТаски', value: 0 },
    { name: 'Сапорт канали', value: 0 },
  ])
  const navigate = useNavigate();

  useEffect(() => {
    const getNameAndRole = async () => {
      try{
        const response = await GetNameAndRoleHandler();
        if (response) {
          setName(response.name);
          setRole(response.role);
        } else navigate('/login');
      } catch (error) {
        console.error('Error verifying token', error);
        navigate('/login');
      }
    }

    const getLessonsCount = async () => {
      try{
        const response = await GetLessonsCountHandler();
        if (response) {
          setLessonsCount(response);
        } else navigate('/login');
      } catch (error) {
        console.error('Error verifying token', error);
        navigate('/login');
      }
    }

    const getRolesCount = async () => {
      try{
        const response = await GetRolesCountHandler();
        if (response) {
          setUsers(response);
        } else navigate('/login');
      } catch (error) {
        console.error('Error verifying token', error);
        navigate('/login');
      }
    }

    const getDeTaskCount = async () => {
      try{
        const response = await GetDeTaskAndSupportCountHandler();
        if (response) {
          setTaskCountAndSupportChannelsCount(response);
        } else navigate('/login');
      } catch (error) {
        console.error('Error verifying token', error);
        navigate('/login');
      }
    }

    getDeTaskCount();
    getRolesCount();
    getLessonsCount();
    getNameAndRole();
  }, []);

  const exitHandler = () => {
    localStorage.removeItem('token');
    navigate('/login');
  }

  return (
    <div className="admin-container">
      <Modal/>
      <DashboardHeader/>

      <div className="admin-content">
        <AddMenu/>

        <div className="user-info">
          <div className="avatar">
            <div className="avatar-placeholder">{name[0]}</div>
          </div>
          <div className="user-data-and-logout">
            <div className="user-data">
              <div className="user-name">{name}</div>
              <div className="user-role">{role}</div>
            </div>
            <div className="logout-button" onClick={exitHandler}>Вийти</div>
          </div>
        </div>

        <div className="card">
          <Graph width={350} height={350} fontSize={24} data={lessonsCount} title="Заплановані заняття" ifEmptyMessage="Немає запланованих занять"/>
          <Graph width={350} height={350} fontSize={24} data={users} title="Користувачі" ifEmptyMessage="Користувачі відсутні"/>
          <Graph width={350} height={350} fontSize={24} data={deTaskCountAndSupportChannelsCount} title="Активні деТаски та Сапорт канали" ifEmptyMessage="Активні завдання відстуні"/>
        </div>
      </div>
    </div>
  );
}