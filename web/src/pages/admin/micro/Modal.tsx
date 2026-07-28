import { useEffect, useState } from 'react';
import '../../../assets/modal.css';
import close from '../../../assets/sources/close.png';
import back from '../../../assets/sources/back.png';
import GetAllStudentsAndGuests from '../../../helpers/GetAllStudentsAndGuests';
import { useNavigate } from 'react-router-dom';
import GetAllTeachers from '../../../helpers/GetAllTeachers';
import GetAllUsers from '../../../helpers/GetAllUsers';
import FindUser from '../../../helpers/FindUser';
import ChangeUserRole from '../../../helpers/ChangeUserRole';
import ChangeUserName from '../../../helpers/ChangeUserName';
import TransferToTrial from '../../../helpers/TransferToTrial';
import TransferToTeacher from '../../../helpers/TransferToTeacher';
import GetUser from '../../../helpers/GetUser';
import DeleteTeacher from '../../../helpers/DeleteTeacher';
import TeachersStudents from '../../../helpers/TeachersStudents';
import ChangeBalance from '../../../helpers/ChangeBalance';
import EditMiroLink from '../../../helpers/EditLink';
import TransferToAnotherTeacher from '../../../helpers/TransferToAnotherTeacher';
import DeleteStudent from '../../../helpers/DeleteStudent';
import TeachersTrialStudents from '../../../helpers/TeachersTrialStudents';
import EventStatus, { callFailedStatus, callSuccessStatus } from './EventStatus';
import { Students, Teachers, User } from './interfaceExamples';
import { UserInterface } from './interface';

export default function Modal() {
    //
    // USERS //
    //
    const rolesTranscript = {
        'admin': 'Адміністратор',
        'teacher': 'Викладач',
        'student': 'Студент',
        'guest': 'Гість'
    } as { [key: string]: string };

    const [eventStatusTitle, setEventStatusTitle] = useState('');
    const [eventStatusDescription, setEventStatusDescription] = useState('');

    const showFailedStatus = (title: string, description: string) => {
        setEventStatusTitle(title);
        setEventStatusDescription(description);
        callFailedStatus();
    }

    const showSuccessStatus = (title: string, description: string) => {
        setEventStatusTitle(title);
        setEventStatusDescription(description);
        callSuccessStatus();
    }

    const navigate = useNavigate();

    const [allUsers, setAllUsers] = useState<UserInterface[]>([User]);

    const [teachers, setTeachers] = useState<UserInterface[]>(Teachers);

    const [allStudents, setAllStudents] = useState<UserInterface[]>(Students);

    const [teacherForTrial, setTeacherForTrial] = useState<string>('');
    const [teacherForClassic, setTeacherForClassic] = useState<string>('');

    const [userDataToFind, setUserDataToFind] = useState<UserInterface>(User);
    const [choosedUser, setChoosedUser] = useState<UserInterface>(User);

    const [operationOpened, setOperationOpened] = useState<boolean>(false);
    const [operationOpenedAll, setOperationOpenedAll] = useState<boolean>(false);

    const [modalFunctionOpened, setModalFunctionOpened] = useState<string>('');
    const [modalFunctionOpenedAll, setModalFunctionOpenedAll] = useState<string>('');

    const [userRole, setUserRole] = useState<string>('');
    const [filterUsers, setFilterUsers] = useState<string>('');

    useEffect(() => {
        const getAllStudents = async () => {
            try{
                const response = await GetAllStudentsAndGuests();
                if (response) {
                    setAllStudents(response);
                }
                else showFailedStatus('Помилка', 'Не вдалося завантажити студентів');
            } catch (error) {
                console.error('Error verifying token', error);
                navigate('/login');
            }
        }

        const getAllTeachers = async () => {
            try{
                const response = await GetAllTeachers();
                if (response) {
                    setTeachers(response);
                }
                else showFailedStatus('Помилка', 'Не вдалося завантажити викладачів');
            } catch (error) {
                console.error('Error verifying token', error);
                navigate('/login');
            }
        }

        const getAllUsers = async () => {
            try{
                const response = await GetAllUsers();
                if (response) {
                    setAllUsers(response);
                }
                else showFailedStatus('Помилка', 'Не вдалося завантажити користувачів');
            } catch (error) {
                console.error('Error verifying token', error);
                navigate('/login');
            }
        }

        getAllUsers();
        getAllTeachers();
        getAllStudents();
    }, [])

    useEffect(() => {
        if (filterUsers !== '') {
            const filteredUsers = allUsers.filter((user) => {
                const searchLower = String(filterUsers).toLowerCase();

                return (
                    (user.name?.toLowerCase().includes(searchLower) ?? false) ||
                    (String(user.id || '').includes(searchLower)) ||
                    (user.individual_count?.toString().includes(searchLower) ?? false) ||
                    (user.count?.toString().includes(searchLower) ?? false)
                );
            });

            setAllUsers(filteredUsers);
        }
        else {
            const getAllUsers = async () => {
                try{
                    const response = await GetAllUsers();
                    if (response) {
                        setAllUsers(response);
                    }
                    else showFailedStatus('Помилка', 'Не вдалося завантажити користувачів');
                } catch (error) {
                    console.error('Error verifying token', error);
                    navigate('/login');
                }
            }

            getAllUsers();
        }


    }, [filterUsers]);

    useEffect(() => {
        const allFunctions = ['change-role-function', 'change-name-function', 'add-to-trial-function', 'add-to-teacher'];

        if (modalFunctionOpened !== '') {
            console.log(modalFunctionOpened);
            const targetElement = document.querySelector(`.${modalFunctionOpened}`) as HTMLElement;
            const userId = userDataToFind.id;

            allFunctions.filter(item => item !== modalFunctionOpened).forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));

            if (targetElement.classList.contains('active')){
                targetElement.classList.remove('active');
                (document.querySelector(`operation-menu-individual`))?.querySelector('.functions')?.classList.remove('active');

                switch (modalFunctionOpened) {
                    case 'change-role-function':
                        document.querySelectorAll('.button-role').forEach(item => {
                            item.classList.remove('active');
                            item.classList.add('hoverd');
                        });

                        if (userRole !== '') {
                            const changeRole = async () => {
                                try{
                                    alert(userRole);
                                    const response = await ChangeUserRole(userId.toString(), userRole);
                                    if (response) {
                                        showSuccessStatus('Успішно', 'Роль успішно змінена');
                                        setUserRole('');
                                    }
                                    else showFailedStatus('Помилка', 'Не вдалося змінити роль');
                                }
                                catch(error){
                                    showFailedStatus('Помилка', 'Не вдалося змінити роль');
                                    console.log(error);
                                }
                            }
                            
                            changeRole();
                        }

                        break;

                    case 'change-name-function':
                        const input = targetElement.querySelector('.form__field') as HTMLInputElement;
                        const changeName = async () => {
                            try{
                                const response = await ChangeUserName(userId.toString(), input.value);
                                if (response) {
                                    showSuccessStatus('Успішно', 'Ім\'я успішно змінено');
                                    input.value = '';
                                    console.log('name changed');
                                }
                                else showFailedStatus('Помилка', 'Не вдалося змінити ім\'я');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося змінити ім\'я');
                                console.log(error);
                            }
                        }

                        if (input && input.value !== '') {
                            changeName();
                        }

                        break;

                    case 'add-to-trial-function':
                        const addToTrial = async () => {
                            try{
                                const response = await TransferToTrial(userId.toString(), teacherForTrial);
                                if (response) {
                                    document.querySelectorAll('.add-to-trial-function > .button-teacher').forEach(item => {
                                        item.classList.remove('active');
                                        item.classList.add('hoverd');
                                    });
                                    showSuccessStatus('Успішно', 'Користувача успішно додано до пробних занять викладачу');
                                    setTeacherForTrial('');
                                    console.log('added to trial');
                                }
                                else showFailedStatus('Помилка', 'Не вдалося додати користувача до пробних занять');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося додати користувача до пробних занять');
                                console.log(error);
                            }
                        }

                        if (teacherForTrial !== '') {
                            addToTrial();
                        }
                        
                        break;

                    case 'add-to-teacher':
                        const addToTeacher = async () => {
                            try{
                                const response = await TransferToTeacher(userId.toString(), teacherForClassic);
                                if (response) {
                                    document.querySelectorAll('.add-to-teacher > .button-teacher').forEach(item => {
                                        item.classList.remove('active');
                                        item.classList.add('hoverd');
                                    });
                                    showSuccessStatus('Успішно', 'Користувача успішно записано до викладача');
                                    setTeacherForClassic('');
                                    console.log('added to teacher');
                                }
                                else showFailedStatus('Помилка', 'Не вдалося записати користувача до викладача');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося записати користувача до викладача');
                                console.log(error);
                            }
                        }

                        if (teacherForClassic !== '') {
                            addToTeacher();
                        }
                        setTeacherForClassic('');
                        break;

                }
            }
            else{
                targetElement.classList.add('active');
                document.querySelector('.functions')?.classList.add('active');
            }
        }
        else{
            console.log(modalFunctionOpened);
            allFunctions.forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));
            document.querySelector('.functions')?.classList.remove('active');
        }
    }, [operationOpened]);

    useEffect(() => {
        const allFunctions = ['all-change-role-function', 'all-change-name-function', 'all-add-to-trial-function', 'all-add-to-teacher'];

        if (modalFunctionOpenedAll !== '') {
            const userId = choosedUser.id;
            console.log(modalFunctionOpenedAll);
            const targetElement = document.querySelector(`.${modalFunctionOpenedAll}`) as HTMLElement;

            allFunctions.filter(item => item !== modalFunctionOpenedAll).forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));

            if (targetElement.classList.contains('active')){
                targetElement.classList.remove('active');
                (document.querySelector('.operation-menu-individual-after-all'))?.querySelector('.functions')?.classList.remove('active');

                switch (modalFunctionOpenedAll) {
                    case 'all-change-role-function':
                        document.querySelectorAll('.button-role').forEach(item => {
                            item.classList.remove('active');
                            item.classList.add('hoverd');
                        });

                        if (userRole !== '') {
                            const changeRole = async () => {
                                try{
                                    const response = await ChangeUserRole(userId.toString(), userRole);
                                    if (response) {
                                        showSuccessStatus('Успішно', 'Роль користувача змінена');
                                        console.log('role changed');
                                        setUserRole('');
                                    }
                                    else showFailedStatus('Помилка', 'Не вдалося змінити роль користувача');
                                }
                                catch(error){
                                    showFailedStatus('Помилка', 'Не вдалося змінити роль користувача');
                                    console.log(error);
                                }
                            }
                            
                            changeRole();
                        }
                        break;

                    case 'all-change-name-function':
                        const input = targetElement.querySelector('.form__field') as HTMLInputElement;
                        const changeName = async () => {
                            try{
                                const response = await ChangeUserName(userId.toString(), input.value);
                                if (response) {
                                    showSuccessStatus('Успішно', 'Ім\'я користувача змінено');
                                    input.value = '';
                                    console.log('name changed');
                                }
                                else showFailedStatus('Помилка', 'Не вдалося змінити ім\'я користувача');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося змінити ім\'я користувача');
                                console.log(error);
                            }
                        }

                        if (input && input.value !== '') {
                            changeName();
                        }

                        break;

                    case 'all-add-to-trial-function':
                        const addToTrial = async () => {
                            try{
                                const response = await TransferToTrial(userId.toString(), teacherForTrial);
                                if (response) {
                                    document.querySelectorAll('.add-to-trial-function > .button-teacher').forEach(item => {
                                        item.classList.remove('active');
                                        item.classList.add('hoverd');
                                    });
                                    showSuccessStatus('Успішно', 'Користувача успішно додано до пробних занять викладачу');
                                    setTeacherForTrial('');
                                    console.log('added to trial');
                                }
                                else showFailedStatus('Помилка', 'Не вдалося записати користувача до пробних занять викладача');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося записати користувача до пробних занять викладача');
                                console.log(error);
                            }
                        }

                        if (teacherForTrial !== '') {
                            addToTrial();
                        }
                        break;

                    case 'all-add-to-teacher':
                        document.querySelectorAll('.add-to-teacher > .button-teacher').forEach(item => {
                            item.classList.remove('active');
                            item.classList.add('hoverd');
                        });
                        const addToTeacher = async () => {
                            try{
                                const response = await TransferToTeacher(userId.toString(), teacherForClassic);
                                if (response) {
                                    document.querySelectorAll('.add-to-teacher > .button-teacher').forEach(item => {
                                        item.classList.remove('active');
                                        item.classList.add('hoverd');
                                    });
                                    showSuccessStatus('Успішно', 'Користувача успішно записано до викладача');
                                    setTeacherForClassic('');
                                    console.log('added to teacher');
                                }
                                else showFailedStatus('Помилка', 'Не вдалося записати користувача до викладача');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося записати користувача до викладача');
                                console.log(error);
                            }
                        }

                        if (teacherForClassic !== '') {
                            addToTeacher();
                        }
                        setTeacherForClassic('');
                        break;

                }
            }
            else{
                targetElement.classList.add('active');
                (document.querySelector('.operation-menu-individual-after-all'))?.querySelector('.functions')?.classList.add('active');
            }
        }
        else{
            console.log(modalFunctionOpenedAll);
            allFunctions.forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));
            document.querySelector('.functions')?.classList.remove('active');
        }
    }, [operationOpenedAll]);

    //navigation
    const afterFindUserGoToOperationMenu = () => {
        const input = document.querySelector('.form__field') as HTMLInputElement;

        if (input.value){
            const getToFindUser = async () => {
                try{
                    const response = await FindUser(input.value);

                    if (!response) showFailedStatus('Помилка', 'Користувача не знайдено');
                    else {
                        setUserDataToFind(response);
                        document.querySelector('.find-user-individual')?.classList.remove('active');
                        document.querySelector('.operation-menu-individual')?.classList.add('active');
                    }
                }
                catch(error){
                    showFailedStatus('Помилка', 'Користувача не знайдено');
                    console.log(error);
                }
            }

            getToFindUser();
        }
        else showFailedStatus('Помилка', 'Введіть дані користувача');
    }

    const backToFindUserAfterOperation = () => {
        document.querySelector('.operation-menu-individual')?.classList.remove('active');
        document.querySelector('.find-user-individual')?.classList.add('active');
    }

    const backToAllUsersIndividual = () => {
        document.querySelector('.operation-menu-individual-after-all')?.classList.remove('active');
        document.querySelector('.all-user-individual')?.classList.add('active');
    }

    const closeModal = () => {
        document.querySelectorAll('.modal')?.forEach(item => item.classList.remove('active'));
    }

    const afterChoosingUserGoToOperationMenuIndividual = (e: React.MouseEvent, id: string) => {
        const getUserData = async () => {
            try{
                const response = await GetUser(id);
                if (!response) showFailedStatus('Помилка', 'Користувача не знайдено');
                else{
                    setChoosedUser(response);
                    document.querySelector('.operation-menu-individual-after-all')?.classList.add('active');
                    document.querySelector('.all-user-individual')?.classList.remove('active');
                }
            }
            catch(error){
                showFailedStatus('Помилка', 'Користувача не знайдено');
                console.log(error);
            }
        }

        getUserData();
    }

    // end navigation

    const openOrFinishOperation = (e: React.MouseEvent, whatNeedToOpen: string) => {
        e.preventDefault();
        const button = e.target as HTMLElement;

        document.querySelectorAll('.functions-button-find-user')
        .forEach(item => item !== button && item.classList.remove('active'));
        
        if (!button.classList.contains('active')) button.classList.add('active');
        else button.classList.remove('active');

        setOperationOpened(!operationOpened);
        setModalFunctionOpened(whatNeedToOpen);
    }

    const openOrFinishOperationAll = (e: React.MouseEvent, whatNeedToOpen: string) => {
        e.preventDefault();
        const button = e.target as HTMLElement;

        (document.querySelector('.operation-menu-individual-after-all'))?.querySelectorAll('.functions-button-find-user')
        .forEach(item => item !== button && item.classList.remove('active'));
        
        if (!button.classList.contains('active')) button.classList.add('active');
        else button.classList.remove('active');

        setOperationOpenedAll(!operationOpenedAll);
        setModalFunctionOpenedAll(whatNeedToOpen);
    }

    const chooseRole = (e: React.MouseEvent, role: string) => {
        const targetElement = e.target as HTMLElement;

        document.querySelectorAll('.button-role').forEach(item => {
            if (item !== targetElement) {
                item.classList.remove('active');
                item.classList.add('hoverd');
            }
        });

        if (targetElement.classList.contains('active')) {
            targetElement.classList.remove('active');
            targetElement.classList.add('hoverd');
            setUserRole('')
        }
        else{
            setUserRole(role)
            targetElement.classList.add('active');
            targetElement.classList.remove('hoverd');
        }
    }

    const addTeacherTrial = (e: React.MouseEvent, id: string) => {
        const targetElement = (e.target as HTMLElement).closest('.button-teacher');

        document.querySelectorAll('.add-to-trial-function.active > .button-teacher').forEach(item => {
            if (item !== targetElement) {
                item.classList.remove('active');
                item.classList.add('hoverd');
            }
        });

        if (targetElement?.classList.contains('active')) {
            targetElement.classList.remove('active');
            targetElement.classList.add('hoverd');
            setTeacherForTrial('')
        }
        else{
            setTeacherForTrial(id)
            targetElement?.classList.add('active');
            targetElement?.classList.remove('hoverd');
        }
    }

    const addTeacherClassic = (e: React.MouseEvent, id: string) => {
        const targetElement = (e.target as HTMLElement).closest('.button-teacher');

        document.querySelectorAll('.add-to-teacher > .button-teacher').forEach(item => {
            if (item !== targetElement) {
                item.classList.remove('active');
                item.classList.add('hoverd');
            }
        });

        if (targetElement?.classList.contains('active')) {
            targetElement.classList.remove('active');
            targetElement.classList.add('hoverd');
            setTeacherForClassic('')
        }
        else{
            setTeacherForClassic(id)
            targetElement?.classList.add('active');
            targetElement?.classList.remove('hoverd');
        }
    }

    //
    // INDIVIDUALS //
    //
    const [userDataToFindLesson, setUserDataToFindLesson] = useState<UserInterface>(User);

    const [allStudentsIndividual, setAllStudentsIndividual] = useState<UserInterface[]>([User]);

    const [teachersStudentsTrialLessons, setTeachersStudentsTrialLessons] = useState<UserInterface[]>([User]);

    const [operationOpenedLessons, setOperationOpenedLessons] = useState<boolean>(false);
    const [operationOpenedAllLessons, setOperationOpenedAllLessons] = useState<boolean>(false);

    const [modalFunctionOpenedLessons, setModalFunctionOpenedLessons] = useState<string>('');
    const [modalFunctionOpenedAllLessons, setModalFunctionOpenedAllLessons] = useState<string>('');

    const [targetTeacherIndividualLessons, setTargetTeacherIndividualLessons] = useState<UserInterface>(User);
    const [operationOpenedTeachers, setOperationOpenedTeachers] = useState<boolean>(false);
    const [modalFunctionOpenedTeachers, setModalFunctionOpenedTeachers] = useState<string>('');

    const [transferToAnotherTeacherLessonsId, setTransferToAnotherTeacherLessonsId] = useState<string>('');

    useEffect(() => {
        const allFunctions = ['change-individual-balance', 'edit-link', 'transfer-to-another-teacher', 'delete-student'];

        if (modalFunctionOpenedLessons !== '') {
            const userId = userDataToFindLesson.id;
            console.log(modalFunctionOpenedLessons);
            const targetElement = document.querySelector(`.${modalFunctionOpenedLessons}`) as HTMLElement;

            allFunctions.filter(item => item !== modalFunctionOpenedLessons).forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));

            if (targetElement.classList.contains('active')){
                targetElement.classList.remove('active');
                (document.querySelector('.operation-menu-individual-lessons'))?.querySelector('.functions')?.classList.remove('active');

                switch (modalFunctionOpenedLessons) {
                    case 'change-individual-balance':
                        const inputBalance = targetElement.querySelector('.form__field--edit-balance-individual') as HTMLInputElement;

                        const changeBalance = async () => {
                            try {
                                const response = await ChangeBalance(userId.toString(), inputBalance.value);
                                console.log(response);
                                if (response) {
                                    showSuccessStatus('Успішно', 'Баланс успішно змінено');
                                    inputBalance.value = '';
                                }
                                else showFailedStatus('Помилка', 'Не вдалося змінити баланс');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося змінити баланс');
                                console.log(error);
                            }
                        }

                        if (inputBalance && inputBalance.value !== '') {
                            changeBalance();
                        }

                        break;

                    case 'edit-link':
                        const inputLink = targetElement.querySelector('.form__field--edit-link') as HTMLInputElement;

                        const editLink = async () => {
                            try {
                                const response = await EditMiroLink(userId.toString(), inputLink.value);

                                if (!response) showFailedStatus('Помилка', 'Не вдалося змінити посилання');
                                else{
                                    showSuccessStatus('Успішно', 'Посилання успішно змінено');
                                    inputLink.value = '';
                                }
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося змінити посилання');
                                console.log(error);
                            }
                        }

                        if (inputLink && inputLink.value !== '') {
                            editLink();
                        }

                        break;

                    case 'transfer-to-another-teacher':
                        const transferToAnotherTeacher = async () => {
                            try {
                                const response = await TransferToAnotherTeacher(userId.toString(), transferToAnotherTeacherLessonsId);

                                if (response) showSuccessStatus('Успішно', 'Студент перенесений на іншого викладача');
                                else showFailedStatus('Помилка', 'Не вдалося перенести студента на іншого викладача');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося перенести студента на іншого викладача');
                                console.log(error);
                            }
                        }

                        document.querySelectorAll('.transfer-to-another-teacher > .button-teacher').forEach(item => {
                            item.classList.remove('active');
                            item.classList.add('hoverd');
                        });

                        if (transferToAnotherTeacherLessonsId !== '') transferToAnotherTeacher();

                        setTransferToAnotherTeacherLessonsId('');

                        break;

                    case 'delete-student':
                        const target = document.querySelector('.agree-with-delete-student-on-individual-lesson') as HTMLElement;

                        const deleteStudent = async () => {
                            try {
                                const response = await DeleteStudent(userId.toString());

                                if (response) showSuccessStatus('Успішно', 'Студент успішно видалений');
                                else showFailedStatus('Помилка', 'Не вдалося видалити студента');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося видалити студента');
                                console.log(error);
                            }
                        }

                        if (target.classList.contains('active')) {
                            target.classList.remove('active');
                            deleteStudent();
                        }

                        break;

                }
            }
            else{
                targetElement.classList.add('active');
                (document.querySelector('.operation-menu-individual-lessons'))?.querySelector('.functions')?.classList.add('active');
            }
        }
        else{
            console.log(modalFunctionOpened);
            allFunctions.forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));
            (document.querySelector('.operation-menu-individual-lessons'))?.querySelector('.functions')?.classList.remove('active');
        }
    }, [operationOpenedLessons]);

    useEffect(() => {
        const allFunctions = ['all-change-individual-balance', 'all-edit-link', 'all-transfer-to-another-teacher', 'all-delete-student'];

        if (modalFunctionOpenedAllLessons !== '') {
            console.log(modalFunctionOpenedLessons);
            const userId = userDataToFindLesson.id;
            const targetElement = document.querySelector(`.${modalFunctionOpenedAllLessons}`) as HTMLElement;

            allFunctions.filter(item => item !== modalFunctionOpenedAllLessons).forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));

            if (targetElement.classList.contains('active')){
                targetElement.classList.remove('active');
                (document.querySelector('.all-operation-menu-individual-lessons'))?.querySelector('.functions')?.classList.remove('active');

                switch (modalFunctionOpenedAllLessons) {
                    case 'all-change-individual-balance':
                        const inputBalance = targetElement.querySelector('.form__field--edit-balance-individual') as HTMLInputElement;

                        const changeBalance = async () => {
                            try {
                                const response = await ChangeBalance(userId.toString(), inputBalance.value);
                                
                                if (response) {
                                    showSuccessStatus('Успішно', 'Баланс успішно змінено');
                                    inputBalance.value = '';
                                }
                                else showFailedStatus('Помилка', 'Не вдалося змінити баланс');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося змінити баланс');
                                console.log(error);
                            }
                        }

                        if (inputBalance && inputBalance.value !== '') {
                            changeBalance();
                        }

                        break;

                    case 'all-edit-link':
                        const inputLink = targetElement.querySelector('.form__field--edit-link') as HTMLInputElement;

                        const editLink = async () => {
                            try {
                                const response = await EditMiroLink(userId.toString(), inputLink.value);

                                if (response) {
                                    showSuccessStatus('Успішно', 'Посилання успішно змінено');
                                    inputLink.value = '';
                                }
                                else showFailedStatus('Помилка', 'Не вдалося змінити посилання');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося змінити посилання');
                                console.log(error);
                            }
                        }

                        if (inputLink && inputLink.value !== '') {
                            editLink();
                        }

                        break;

                    case 'all-transfer-to-another-teacher':
                        const transferToAnotherTeacher = async () => {
                            try {
                                const response = await TransferToAnotherTeacher(userId.toString(), transferToAnotherTeacherLessonsId);

                                if (response) showSuccessStatus('Успішно', 'Студент перенесений до іншого викладача');
                                else showFailedStatus('Помилка', 'Не вдалося перенести студента до іншого викладача');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося перенести студента до іншого викладача');
                                console.log(error);
                            }
                        }

                        document.querySelectorAll('.all-transfer-to-another-teacher > .button-teacher').forEach(item => {
                            item.classList.remove('active');
                            item.classList.add('hoverd');
                        });

                        if (transferToAnotherTeacherLessonsId !== ''){
                            transferToAnotherTeacher();
                        }

                        setTransferToAnotherTeacherLessonsId('');

                        break;

                    case 'all-delete-student':
                        const target = targetElement.querySelector('.agree-with-delete-student-on-individual-lesson') as HTMLElement;

                        const deleteStudent = async () => {
                            try {
                                const response = await DeleteStudent(userId.toString());

                                if (response) showSuccessStatus('Успішно', 'Студент успішно видалений');
                                else showFailedStatus('Помилка', 'Не вдалося видалити студента');
                            }
                            catch (error) {
                                showFailedStatus('Помилка', 'Не вдалося видалити студента');
                                console.log(error);
                            }
                        }

                        if (target.classList.contains('active')) {
                            target.classList.remove('active');
                            deleteStudent();
                        }

                        break;

                }
            }
            else{
                targetElement.classList.add('active');
                (document.querySelector('.all-operation-menu-individual-lessons'))?.querySelector('.functions')?.classList.add('active');
            }
        }
        else{
            console.log(modalFunctionOpened);
            allFunctions.forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));
            (document.querySelector('.all-operation-menu-individual-lessons'))?.querySelector('.functions')?.classList.remove('active');
        }
    }, [operationOpenedAllLessons]);

    useEffect(() => {
        const allFunctions = ['students', 'delete-teacher', 'trial-students'];

        if (modalFunctionOpenedTeachers !== '') {
            console.log(modalFunctionOpenedTeachers);

            const teacherId = targetTeacherIndividualLessons.id;
            const targetElement = document.querySelector(`.${modalFunctionOpenedTeachers}`) as HTMLElement;

            allFunctions.filter(item => item !== modalFunctionOpenedTeachers).forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));

            if (targetElement.classList.contains('active')){
                targetElement.classList.remove('active');
                (document.querySelector('.operation-menu-choosed-teacher'))?.querySelector('.functions')?.classList.remove('active');

                switch (modalFunctionOpenedTeachers) {
                    case 'delete-teacher':
                        const deleteTeacher = async () => {
                            try{
                                const response = await DeleteTeacher(teacherId.toString());
                                console.log(response);
                                if (!response) showFailedStatus('Помилка', 'Не вдалося видалити викладача');
                                else showSuccessStatus('Успішно', 'Викладача успішно видалено');
                            }
                            catch(error){
                                showFailedStatus('Помилка', 'Не вдалося видалити викладача');
                                console.log(error);
                            }
                        }

                        const target = document.querySelector('.agree-with-delete-teacher-on-individual-lesson') as HTMLElement;

                        if (target.classList.contains('active')) {
                            target.classList.remove('active');
                            deleteTeacher();
                        }

                        break;

                }
            }
            else{
                targetElement.classList.add('active');
                (document.querySelector('.operation-menu-choosed-teacher'))?.querySelector('.functions')?.classList.add('active');
            }
        }
        else{
            console.log(modalFunctionOpenedTeachers);
            allFunctions.forEach(item => document.querySelector(`.${item}`)?.classList.remove('active'));
            (document.querySelector('.operation-menu-choosed-teacher'))?.querySelector('.functions')?.classList.remove('active');
        }
    }, [operationOpenedTeachers]);

    const afterFindUserGoToOperationMenuLessons = () => {
        const input = document.querySelector('.form__field--name') as HTMLInputElement;

        const getToFindUser = async () => {
            try{
                const response = await FindUser(input.value);
                
                if (!response) showFailedStatus('Помилка', 'Користувача не знайдено');
                else {
                    document.querySelector('.find-user-individual-lessons')?.classList.remove('active');
                    document.querySelector('.operation-menu-individual-lessons')?.classList.add('active');
                    setUserDataToFindLesson(response);
                }
            } catch (error) {
                showFailedStatus('Помилка', 'Користувача не знайдено');
                console.error('Error verifying token', error);
            }
        }

        if (input.value){
            getToFindUser();
        }
        else showFailedStatus('Помилка', 'Введіть дані користувача');
    }

    const openOrFinishOperationLessons = (e: React.MouseEvent, whatNeedToOpen: string) => {
        e.preventDefault();
        const button = e.target as HTMLElement;

        document.querySelectorAll('.functions-button-find-user')
        .forEach(item => item !== button && item.classList.remove('active'));
        
        if (!button.classList.contains('active')) button.classList.add('active');
        else button.classList.remove('active');

        setOperationOpenedLessons(!operationOpenedLessons);
        setModalFunctionOpenedLessons(whatNeedToOpen);
    }

    const openOrFinishOperationAllLessons = (e: React.MouseEvent, whatNeedToOpen: string) => {
        e.preventDefault();
        const button = e.target as HTMLElement;

        document.querySelectorAll('.functions-button-find-user')
        .forEach(item => item !== button && item.classList.remove('active'));
        
        if (!button.classList.contains('active')) button.classList.add('active');
        else button.classList.remove('active');

        setOperationOpenedAllLessons(!operationOpenedAllLessons);
        setModalFunctionOpenedAllLessons(whatNeedToOpen);
    }

    const transferToAnotherTeacherLessons = (e: React.MouseEvent,  name: string) => {
        const targetElement = (e.target as HTMLElement).closest('.button-teacher');

        document.querySelectorAll('.transfer-to-another-teacher.active > .button-teacher').forEach(item => {
            if (item !== targetElement) {
                item.classList.remove('active');
                item.classList.add('hoverd');
            }
        });

        if (targetElement?.classList.contains('active')) {
            targetElement.classList.remove('active');
            targetElement.classList.add('hoverd');
            setTransferToAnotherTeacherLessonsId('');
        }
        else {
            targetElement?.classList.remove('hoverd');
            targetElement?.classList.add('active');
            setTransferToAnotherTeacherLessonsId(name);
        }
    }

    const agreeWithDeleteStudentLessons = () => {
        document.querySelector('.agree-with-delete-student-on-individual-lesson')?.classList.toggle('active');
        document.querySelector('.agree-with-delete-student-on-individual-lesson')?.classList.toggle('hoverd');
    }

    const goToOperationMenuWithTeacherIndividualLessons = (e: React.MouseEvent, id: string) => {
        const getUserData = async () => {
            try{
                const response = await GetUser(id);
                if (!response) showFailedStatus('Помилка', 'Користувача не знайдено');
                else{
                    setTargetTeacherIndividualLessons(response);
                    document.querySelector('.operation-menu-choosed-teacher')?.classList.add('active');
                    document.querySelector('.all-our-teachers-individual-lessons')?.classList.remove('active');
                }
            } catch (error) {
                showFailedStatus('Помилка', 'Користувача не знайдено');
                console.error('Error verifying token', error);
            }
        }

        getUserData();
    }

    const agreeWithDeleteTeacherLessons = () => {
        document.querySelector('.agree-with-delete-teacher-on-individual-lesson')?.classList.toggle('active');
        document.querySelector('.agree-with-delete-teacher-on-individual-lesson')?.classList.toggle('hoverd');
    }

    const openOrFinishOperationTeachers = (e: React.MouseEvent, whatNeedToOpen: string) => {
        e.preventDefault();
        const button = e.target as HTMLElement;

        const getTeachersStudents = async () => {
            try{
                const response = await TeachersStudents((targetTeacherIndividualLessons.id).toString());
                if (!response) showFailedStatus('Помилка', 'Студентів викладача не знайдено');
                else setAllStudentsIndividual(response);
            }
            catch(error){
                showFailedStatus('Помилка', 'Студентів викладача не знайдено');
                console.log(error);
            }
        }

        const getTeachersStudentsTrial = async () => {
            try{
                const response = await TeachersTrialStudents((targetTeacherIndividualLessons.id).toString());
                if (!response) showFailedStatus('Помилка', 'Студентів викладача в майбутньому пробних занять не знайдено');
                else setTeachersStudentsTrialLessons(response);
                console.log(response);
            }
            catch(error){
                console.log(error);
            }
        }

        document.querySelectorAll('.functions-button-find-user')
        .forEach(item => item !== button && item.classList.remove('active'));
        
        if (!button.classList.contains('active')){
            button.classList.add('active');

            if (whatNeedToOpen === 'students'){
                getTeachersStudents();
            }
            else if (whatNeedToOpen === 'trial-students'){
                getTeachersStudentsTrial();
            }
        }
        else button.classList.remove('active');

        setOperationOpenedTeachers(!operationOpenedTeachers);
        setModalFunctionOpenedTeachers(whatNeedToOpen);
    }

    const afterAllStudentsIndividualLessonsGotToOperationMenu = (e: React.MouseEvent, id: string) => {
        const getUserData = async () => {
            try{
                const response = await GetUser(id);
                if (!response) return alert('Користувача не знайдено');
                setUserDataToFindLesson(response);
            } catch (error) {
                console.error('Error verifying token', error);
            }
        }

        getUserData();
        document.querySelector('.all-our-students-individual-lessons')?.classList.remove('active');
        document.querySelector('.all-operation-menu-individual-lessons')?.classList.add('active');
    }

    // navigation

    const backToFindUserAfterOperationLessons = () => {
        document.querySelector('.operation-menu-individual-lessons')?.classList.remove('active');
        document.querySelector('.find-user-individual-lessons')?.classList.add('active');
    }

    const backToAllTeachersLessons = () => {
        document.querySelector('.operation-menu-choosed-teacher')?.classList.remove('active');
        document.querySelector('.all-our-teachers-individual-lessons')?.classList.add('active');
    }

    const backToAllUsersIndividualLessons = () => {
        document.querySelector('.all-operation-menu-individual-lessons')?.classList.remove('active');
        document.querySelector('.all-our-students-individual-lessons')?.classList.add('active');
    }
    
    return (
        <>
            <EventStatus title={eventStatusTitle} description={eventStatusDescription}/>
            
            <div className="modal find-user-individual">
                <div className="modal-content">
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">Введіть дані користувача</div>
                        <div className="modal-description">[ Telegram Id, повне ім'я, номер телефону, нік в Telegram ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="form__group field">
                            <input type="input" className="form__field" placeholder="Name"/>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <div className="find-user" onClick={afterFindUserGoToOperationMenu}>Знайти</div>
                    </div>
                </div>
            </div>

            <div className="modal operation-menu-individual">
                <div className="modal-content">
                   <img src={back} alt="" className="button-back" onClick={backToFindUserAfterOperation} />
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">{userDataToFind.name}</div>
                        <div className="modal-description">[ Виберіть операцію та виконайте її ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="info-user">
                            <div className="info-user__item"><b>Telegram Id:</b> {userDataToFind.id}</div>
                            <div className="info-user__item"><b>Повне ім'я:</b> {userDataToFind.name}</div>
                            <div className="info-user__item"><b>Роль:</b> {rolesTranscript[userDataToFind.role || 'guest']}</div>
                            <div className="info-user__item"><b>Номер телефону:</b> {userDataToFind.number}</div>
                            <div className="info-user__item"><b>Нік в Telegram:</b> @{userDataToFind.username}</div>
                            { (userDataToFind.role == 'student' || userDataToFind.role == 'guest') && <div className="info-user__item"><b>Баланс індивідуальних занять:</b> {userDataToFind.individual_count??0}хв</div> }
                            { (userDataToFind.role == 'student' || userDataToFind.role == 'guest') && <div className="info-user__item"><b>Баланс клубних занять:</b> {userDataToFind.count ?? 0} шт.</div> }
                            { (userDataToFind.role == 'student' || userDataToFind.role == 'guest') && <div className="info-user__item"><b>Заплановано індивідуальних занять:</b> {userDataToFind.individual_lessons?.length ?? 0} шт.</div> }
                            { (userDataToFind.role == 'student' || userDataToFind.role == 'guest') && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {userDataToFind.recordClubs?.length ?? 0} шт.</div> }
                            { userDataToFind.role == 'teacher' && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {userDataToFind.recordClubs?.length ?? 0} шт.</div> }
                            { userDataToFind.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів:</b> {userDataToFind.registered_students?.length ?? 0} шт.</div> }
                            { userDataToFind.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів на пробне:</b> {userDataToFind.trial_students?.length ?? 0} шт.</div> }
                            { userDataToFind.role == 'teacher' && <div className="info-user__item"><b>Кількість активних деТасків:</b> {userDataToFind.set_detasks?.length ?? 0} шт.</div> }
                            { userDataToFind.role == 'teacher' && <div className="info-user__item"><b>Кількість запланованих індивідуальних занять:</b> {userDataToFind.set_individual_lessons?.length ?? 0} хв</div> }
                        </div>
                    </div>
                    <div className="modal-footer">
                        {userDataToFind.role == 'guest' ?
                        <>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperation(e, 'change-role-function')}>Змінити роль</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperation(e, 'change-name-function')}>Змінити ім'я</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperation(e, 'add-to-trial-function')}>Додати на пробне</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperation(e, 'add-to-teacher')}>Додати викладачеві</div>
                        </>
                             :
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperation(e, 'change-name-function')}>Змінити ім'я</div>
                        
                        }
                    </div>
                    <div className="functions">
                        <div className="change-role-function">
                            <div className="button-role hoverd" onClick={(e) => chooseRole(e, 'admin')}>Адміністратор</div>
                            <div className="button-role hoverd" onClick={(e) => chooseRole(e, 'student')}>Студент</div>
                            <div className="button-role hoverd" onClick={(e) => chooseRole(e, 'teacher')}>Викладач</div>
                        </div>

                        <div className="change-name-function">
                            <div className="form__group field">
                                <input type="input" className="form__field" placeholder="Name"/>
                            </div>
                        </div>

                        <div className="add-to-trial-function">
                            {teachers.map((item, index) => <div className="button-teacher hoverd" key={index} onClick={(e) => addTeacherTrial(e, item.id.toString())}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість пробних учнів:</b> {item.trial_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних учнів:</b> {item.registered_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Запланованих індивідуальних занять:</b> {item.set_individual_lessons?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Запланованих клубних занять:</b> {item.recordClubs?.length || 0}</div>
                                </div>
                            </div>)}
                        </div>

                        <div className="add-to-teacher">
                            {teachers.map((item, index) => <div className="button-teacher hoverd" key={index} onClick={(e) => addTeacherClassic(e, item.id.toString())}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних учнів:</b> {item.registered_students?.length || 0}</div>
                                </div>
                            </div>)}
                        </div>
                    </div>
                </div>
            </div>

            <div className="modal operation-menu-individual-after-all">
                <div className="modal-content">
                   <img src={back} alt="" className="button-back" onClick={backToAllUsersIndividual} />
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">{choosedUser.name}</div>
                        <div className="modal-description">[ Виберіть операцію та виконайте її ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="info-user">
                            <div className="info-user__item"><b>Telegram Id:</b> {choosedUser.id}</div>
                            <div className="info-user__item"><b>Повне ім'я:</b> {choosedUser.name}</div>
                            <div className="info-user__item"><b>Роль:</b> {rolesTranscript[choosedUser.role || 'guest']}</div>
                            <div className="info-user__item"><b>Номер телефону:</b> {choosedUser.number}</div>
                            <div className="info-user__item"><b>Нік в Telegram:</b> @{choosedUser.username}</div>
                            { (choosedUser.role == 'student' || choosedUser.role == 'guest') && <div className="info-user__item"><b>Баланс індивідуальних занять:</b> {choosedUser.individual_count??0}хв</div> }
                            { (choosedUser.role == 'student' || choosedUser.role == 'guest') && <div className="info-user__item"><b>Баланс клубних занять:</b> {choosedUser.count ?? 0} шт.</div> }
                            { (choosedUser.role == 'student' || choosedUser.role == 'guest') && <div className="info-user__item"><b>Заплановано індивідуальних занять:</b> {choosedUser.individual_lessons?.length ?? 0} шт.</div> }
                            { (choosedUser.role == 'student' || choosedUser.role == 'guest') && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {choosedUser.recordClubs?.length ?? 0} шт.</div> }
                            { choosedUser.role == 'teacher' && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {choosedUser.recordClubs?.length ?? 0} шт.</div> }
                            { choosedUser.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів:</b> {choosedUser.registered_students?.length ?? 0} шт.</div> }
                            { choosedUser.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів на пробне:</b> {choosedUser.trial_students?.length ?? 0} шт.</div> }
                            { choosedUser.role == 'teacher' && <div className="info-user__item"><b>Кількість активних деТасків:</b> {choosedUser.set_detasks?.length ?? 0} шт.</div> }
                            { choosedUser.role == 'teacher' && <div className="info-user__item"><b>Кількість запланованих індивідуальних занять:</b> {choosedUser.set_individual_lessons?.length ?? 0} хв</div> }
                        </div>
                    </div>
                    <div className="modal-footer">
                        {choosedUser.role == 'guest' ?
                        <>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAll(e, 'all-change-role-function')}>Змінити роль</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAll(e, 'all-change-name-function')}>Змінити ім'я</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAll(e, 'all-add-to-trial-function')}>Додати на пробне</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAll(e, 'all-add-to-teacher')}>Додати викладачеві</div>
                        </>
                             :
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAll(e, 'all-change-name-function')}>Змінити ім'я</div>
                        
                        }
                    </div>
                    <div className="functions">
                        <div className="all-change-role-function">
                            <div className="button-role hoverd" onClick={(e) => chooseRole(e, 'admin')}>Адміністратор</div>
                            <div className="button-role hoverd" onClick={(e) => chooseRole(e, 'student')}>Студент</div>
                            <div className="button-role hoverd" onClick={(e) => chooseRole(e, 'teacher')}>Викладач</div>
                        </div>

                        <div className="all-change-name-function">
                            <div className="form__group field">
                                <input type="input" className="form__field" placeholder="Name"/>
                            </div>
                        </div>

                        <div className="all-add-to-trial-function">
                            {teachers.map((item, index) => <div className="button-teacher hoverd" key={index} onClick={(e) => addTeacherTrial(e, item.id.toString())}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість пробних учнів:</b> {item.trial_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Кількість клубних занять:</b> {item.recordClubs?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних учнів:</b> {item.registered_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних занять:</b> {item.set_individual_lessons?.length || 0}</div>
                                </div>
                            </div>)}
                        </div>

                        <div className="all-add-to-teacher">
                            {teachers.map((item, index) => <div className="button-teacher hoverd" key={index} onClick={(e) => addTeacherClassic(e, item.id.toString())}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних учнів:</b> {item.registered_students?.length || 0}</div>
                                </div>
                            </div>)}
                        </div>
                    </div>
                </div>
            </div>

            <div className="modal all-user-individual">
                <div className="modal-content">
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">Виберіть користувача</div>
                        <div className="modal-description">[ Користуйтесь пошуком для фільтрації ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="all-user-individual-body">
                            <div className="form__group field">
                                <input type="input" className="form__field" placeholder="Name" onChange={(e) => setFilterUsers(e.target.value)}/>
                            </div>
                            <div className="students-individual">
                                {allUsers.map((item, index) => 
                                    <div className="button-teacher hoverd" key={index} onClick={(e) => afterChoosingUserGoToOperationMenuIndividual(e, item.id.toString())}>
                                        <div className="user-main">
                                            <div className="user-name">{item.name}</div>
                                            <div className="user-id">{item.id}</div>
                                        </div>
                                        <div className="user-stats">
                                            <div className="user-stats__item"><b>Роль:</b> {rolesTranscript[item.role]}</div>
                                            <div className="user-stats__item"><b>Telegram:</b> @{item.username}</div>
                                            <div className="user-stats__item"><b>Телефон:</b> {item.number}</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>


            {/* INDIVIDUAL */}


            <div className="modal find-user-individual-lessons">
                <div className="modal-content">
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">Введіть дані користувача</div>
                        <div className="modal-description">[ Telegram Id, повне ім'я, номер телефону, нік в Telegram ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="form__group field">
                            <input type="input" className="form__field form__field--name" placeholder="Name"/>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <div className="find-user" onClick={afterFindUserGoToOperationMenuLessons}>Знайти</div>
                    </div>
                </div>
            </div>

            <div className="modal operation-menu-individual-lessons">
                <div className="modal-content">
                   <img src={back} alt="" className="button-back" onClick={backToFindUserAfterOperationLessons} />
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">{userDataToFindLesson.name}</div>
                        <div className="modal-description">[ Виберіть операцію та виконайте її ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="info-user">
                            <div className="info-user__item"><b>Telegram Id:</b> {userDataToFindLesson.id}</div>
                            <div className="info-user__item"><b>Повне ім'я:</b> {userDataToFindLesson.name}</div>
                            <div className="info-user__item"><b>Роль:</b> {rolesTranscript[userDataToFindLesson.role || 'guest']}</div>
                            <div className="info-user__item"><b>Номер телефону:</b> {userDataToFindLesson.number}</div>
                            <div className="info-user__item"><b>Нік в Telegram:</b> @{userDataToFindLesson.username}</div>
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Баланс індивідуальних занять:</b> {userDataToFindLesson.individual_count??0}хв</div> }
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Баланс клубних занять:</b> {userDataToFindLesson.count ?? 0} шт.</div> }
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Заплановано індивідуальних занять:</b> {userDataToFindLesson.individual_lessons?.length ?? 0} шт.</div> }
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {userDataToFindLesson.recordClubs?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {userDataToFindLesson.recordClubs?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів:</b> {userDataToFindLesson.registered_students?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів на пробне:</b> {userDataToFindLesson.trial_students?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість активних деТасків:</b> {userDataToFindLesson.set_detasks?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість запланованих індивідуальних занять:</b> {userDataToFindLesson.set_individual_lessons?.length ?? 0} хв</div> }
                        </div>
                    </div>
                    <div className="modal-footer">
                        <>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationLessons(e, 'change-individual-balance')}>Змінити баланс занять</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationLessons(e, 'edit-link')}>Змінити лінк</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationLessons(e, 'transfer-to-another-teacher')}>Перевести до іншого викладача</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationLessons(e, 'delete-student')}>Видалити студента</div>
                        </>
                    </div>
                    <div className="functions">
                        <div className="change-individual-balance">
                            <div className="form__group field">
                                <input type="input" className="form__field form__field--edit-balance-individual" placeholder="5"/>
                            </div>
                        </div>

                        <div className="edit-link">
                            <div className="form__group field">
                                <input type="input" className="form__field form__field--edit-link" placeholder="miro.com"/>
                            </div>
                        </div>

                        <div className="transfer-to-another-teacher">
                            {teachers.map((item, index) => <div className="button-teacher transfer hoverd" key={index} onClick={(e) => transferToAnotherTeacherLessons(e, item.name)}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість пробних учнів:</b> {item.trial_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Індивідуальних учнів:</b> {item.individual_count || 0}</div>
                                    <div className="teacher-stats__item"><b>Активних деТасків:</b> {item.set_detasks?.length || 0}</div>
                                </div>
                            </div>)}
                        </div>

                        <div className="delete-student">
                            <div className="agree-with-delete-student-on-individual-lesson hoverd" onClick={agreeWithDeleteStudentLessons}>
                                Підтверджую
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="modal all-our-teachers-individual-lessons">
                <div className="modal-content">
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">Викладачі</div>
                        <div className="modal-description">[ Виберіть викладача для подальших дій ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="all-user-individual-body">
                            <div className="students-individual">
                                {teachers.map((item, index) => <div className="button-teacher transfer hoverd" key={index} onClick={(e) => goToOperationMenuWithTeacherIndividualLessons(e, item.id.toString())}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Індивідуальних учнів:</b> {item.registered_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Пробних учнів:</b> {item.trial_students?.length || 0}</div>
                                </div>
                            </div>)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="modal operation-menu-choosed-teacher">
                <div className="modal-content">
                   <img src={back} alt="" className="button-back" onClick={backToAllTeachersLessons} />
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">{targetTeacherIndividualLessons.name}</div>
                        <div className="modal-description">[ Виберіть операцію та виконайте її ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="info-user">
                            <div className="info-user__item"><b>Telegram Id:</b> {targetTeacherIndividualLessons.id}</div>
                            <div className="info-user__item"><b>Повне ім'я:</b> {targetTeacherIndividualLessons.name}</div>
                            <div className="info-user__item"><b>Роль:</b> {rolesTranscript[targetTeacherIndividualLessons.role || 'guest']}</div>
                            <div className="info-user__item"><b>Номер телефону:</b> {targetTeacherIndividualLessons.number}</div>
                            <div className="info-user__item"><b>Нік в Telegram:</b> @{targetTeacherIndividualLessons.username}</div>
                            { (targetTeacherIndividualLessons.role == 'student' || targetTeacherIndividualLessons.role == 'guest') && <div className="info-user__item"><b>Баланс індивідуальних занять:</b> {targetTeacherIndividualLessons.individual_count??0}хв</div> }
                            { (targetTeacherIndividualLessons.role == 'student' || targetTeacherIndividualLessons.role == 'guest') && <div className="info-user__item"><b>Баланс клубних занять:</b> {targetTeacherIndividualLessons.count ?? 0} шт.</div> }
                            { (targetTeacherIndividualLessons.role == 'student' || targetTeacherIndividualLessons.role == 'guest') && <div className="info-user__item"><b>Заплановано індивідуальних занять:</b> {targetTeacherIndividualLessons.individual_lessons?.length ?? 0} шт.</div> }
                            { (targetTeacherIndividualLessons.role == 'student' || targetTeacherIndividualLessons.role == 'guest') && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {targetTeacherIndividualLessons.recordClubs?.length ?? 0} шт.</div> }
                            { targetTeacherIndividualLessons.role == 'teacher' && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {targetTeacherIndividualLessons.recordClubs?.length ?? 0} шт.</div> }
                            { targetTeacherIndividualLessons.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів:</b> {targetTeacherIndividualLessons.registered_students?.length ?? 0} шт.</div> }
                            { targetTeacherIndividualLessons.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів на пробне:</b> {targetTeacherIndividualLessons.trial_students?.length ?? 0} шт.</div> }
                            { targetTeacherIndividualLessons.role == 'teacher' && <div className="info-user__item"><b>Кількість активних деТасків:</b> {targetTeacherIndividualLessons.set_detasks?.length ?? 0} шт.</div> }
                            { targetTeacherIndividualLessons.role == 'teacher' && <div className="info-user__item"><b>Кількість запланованих індивідуальних занять:</b> {targetTeacherIndividualLessons.set_individual_lessons?.length ?? 0} хв</div> }
                        </div>
                    </div>
                    <div className="modal-footer">
                        <>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationTeachers(e, 'students')}>Студенти викладача</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationTeachers(e, 'trial-students')}>Пробні студенти викладача</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationTeachers(e, 'delete-teacher')}>Зняти з ролі</div>
                        </>
                    </div>
                    <div className="functions">
                        <div className="students">
                            {allStudentsIndividual.length > 0 ?
                            allStudentsIndividual.map((item, index) => <div className="button-teacher transfer hoverd" key={index}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Баланс індивідуальних занять:</b> {item.individual_count || 0} хв</div>
                                    <div className="teacher-stats__item"><b>Заплановано індивідуальних занять:</b> {item.individual_lessons?.length || 0} хв</div>
                                </div>
                            </div>)
                            : <div className="no-students" style={{textAlign: 'center'}}>Немає студентів</div>}
                        </div>

                        <div className="trial-students">
                            {teachersStudentsTrialLessons.length > 0 ?
                            teachersStudentsTrialLessons.map((item, index) => <div className="button-teacher transfer hoverd" key={index}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Чи заплановане пробне заняття: </b> {Boolean(item.trial) ? 'Так' : 'Ні'}</div>
                                </div>
                            </div>)
                            : <div className="no-students" style={{textAlign: 'center'}}>Немає студентів</div>}
                        </div>

                        <div className="delete-teacher">
                            <div className="agree-with-delete-teacher-on-individual-lesson hoverd" onClick={agreeWithDeleteTeacherLessons}>
                                Підтверджую
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="modal all-our-students-individual-lessons">
                <div className="modal-content">
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">Студенти</div>
                        <div className="modal-description">[ Виберіть студента для подальших дій ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="all-user-individual-body">
                            <div className="students-individual">
                                {allStudents.filter(item => item.individual_count && item.individual_count >= 0).map((item, index) => <div className="button-teacher transfer hoverd" key={index} onClick={(e) => afterAllStudentsIndividualLessonsGotToOperationMenu(e, item.id.toString())}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних занять:</b> {item.individual_count || 0} хв</div>
                                    <div className="teacher-stats__item"><b>Запланованих індивідуальних занять:</b> {item.individual_lessons?.length || 0} хв</div>
                                </div>
                            </div>)}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="modal all-operation-menu-individual-lessons">
                <div className="modal-content">
                   <img src={back} alt="" className="button-back" onClick={backToAllUsersIndividualLessons} />
                    <img src={close} alt="" className="exit-button" onClick={closeModal} />
                    <div className="modal-header">
                        <div className="modal-title">{userDataToFindLesson.name}</div>
                        <div className="modal-description">[ Виберіть операцію та виконайте її ]</div>
                    </div>
                    <div className="modal-body">
                        <div className="info-user">
                            <div className="info-user__item"><b>Telegram Id:</b> {userDataToFindLesson.id}</div>
                            <div className="info-user__item"><b>Повне ім'я:</b> {userDataToFindLesson.name}</div>
                            <div className="info-user__item"><b>Роль:</b> {rolesTranscript[userDataToFindLesson.role || 'guest']}</div>
                            <div className="info-user__item"><b>Номер телефону:</b> {userDataToFindLesson.number}</div>
                            <div className="info-user__item"><b>Нік в Telegram:</b> @{userDataToFindLesson.username}</div>
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Баланс індивідуальних занять:</b> {userDataToFindLesson.individual_count??0}хв</div> }
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Баланс клубних занять:</b> {userDataToFindLesson.count ?? 0} шт.</div> }
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Заплановано індивідуальних занять:</b> {userDataToFindLesson.individual_lessons?.length ?? 0} шт.</div> }
                            { (userDataToFindLesson.role == 'student' || userDataToFindLesson.role == 'guest') && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {userDataToFindLesson.recordClubs?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Записаний(-а) на клубні заняття:</b> {userDataToFindLesson.recordClubs?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів:</b> {userDataToFindLesson.registered_students?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість студентів на пробне:</b> {userDataToFindLesson.trial_students?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість активних деТасків:</b> {userDataToFindLesson.set_detasks?.length ?? 0} шт.</div> }
                            { userDataToFindLesson.role == 'teacher' && <div className="info-user__item"><b>Кількість запланованих індивідуальних занять:</b> {userDataToFindLesson.set_individual_lessons?.length ?? 0} хв</div> }
                        </div>
                    </div>
                    <div className="modal-footer">
                        <>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAllLessons(e, 'all-change-individual-balance')}>Змінити баланс занять</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAllLessons(e, 'all-edit-link')}>Змінити лінк</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAllLessons(e, 'all-transfer-to-another-teacher')}>Перевести до іншого викладача</div>
                            <div className="functions-button-find-user" onClick={(e) => openOrFinishOperationAllLessons(e, 'all-delete-student')}>Видалити студента</div>
                        </>
                    </div>
                    <div className="functions">
                        <div className="all-change-individual-balance">
                            <div className="form__group field">
                                <input type="input" className="form__field form__field--edit-balance-individual" placeholder="5"/>
                            </div>
                        </div>

                        <div className="all-edit-link">
                            <div className="form__group field">
                                <input type="input" className="form__field form__field--edit-link" placeholder="miro.com"/>
                            </div>
                        </div>

                        <div className="all-transfer-to-another-teacher">
                            {teachers.map((item, index) => <div className="button-teacher transfer hoverd" key={index} onClick={(e) => transferToAnotherTeacherLessons(e, item.name)}>
                                <div className="teacher-main">
                                    <div className="teacher-name">{item.name}</div>
                                    <div className="teacher-id">{item.id}</div>
                                </div>
                                <div className="teacher-stats">
                                    <div className="teacher-stats__item"><b>Кількість пробних учнів:</b> {item.trial_students?.length || 0}</div>
                                    <div className="teacher-stats__item"><b>Кількість індивідуальних учнів:</b> {item.registered_students?.length || 0}</div>
                                </div>
                            </div>)}
                        </div>

                        <div className="all-delete-student">
                            <div className="agree-with-delete-student-on-individual-lesson hoverd" onClick={agreeWithDeleteStudentLessons}>
                                Підтверджую
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}