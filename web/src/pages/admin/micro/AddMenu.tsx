const CloseAllAdd = () => {
    const addMenu = document.querySelectorAll('.additional-menu') as NodeListOf<HTMLElement>,
        menuItems = document.querySelectorAll('.menu-item') as NodeListOf<HTMLElement>;

    addMenu.forEach(item => item.classList.remove('active'));
    menuItems.forEach(item => {item.classList.remove('active'); item.classList.add('hoverd')});
}

const openFindUserIndividual = () => {
    console.log('openFindUserIndividual');
    CloseAllAdd();
    document.querySelector('.find-user-individual')?.classList.add('active');
}

const openAllUsersIndividual = () => {
    console.log('openAllUsersIndividual');
    CloseAllAdd();
    document.querySelector('.all-user-individual')?.classList.add('active');
}

const openFindUserIndividualLessons = () => {
    console.log('openFindUserIndividualLessons');
    CloseAllAdd();
    document.querySelector('.find-user-individual-lessons')?.classList.add('active');
}

const openAllOurTeachersIndividualLessons = () => {
    console.log('openAllOurTeachersLessons');
    CloseAllAdd();
    document.querySelector('.all-our-teachers-individual-lessons')?.classList.add('active');
}

const openAllOurStudentsIndividualLessons = () => {
    console.log('openAllOurStudentsLessons');
    CloseAllAdd();
    document.querySelector('.all-our-students-individual-lessons')?.classList.add('active');
}

const openCreateClub = () => {
    console.log("openCreateClub");
    CloseAllAdd();
    document.querySelector('.clubs-create')?.classList.add('active');
}

export default function AddMenu() {
    return (
        <>
            <div className="additional-menu users">
                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text green">Знайти користувача за данними</div>
                    </div>

                    <div className="content">
                        <div className="content-item" onClick={openFindUserIndividual}>
                            <div className="group-title">

                                <div className="title">Пошук</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text blue">Всі Користувачі</div>
                    </div>

                    <div className="content">
                        <div className="content-item" onClick={openAllUsersIndividual}>
                            <div className="group-title">
                                <div className="title">Показати</div>
                            </div>
                            
                        </div>
                    </div>
                </div>
                
            </div>

            <div className="additional-menu clubs">
                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text blue">Клуби</div>
                    </div>

                    <div className="content">
                        <div className="content-item" onClick={openCreateClub}>
                            <div className="group-title">
                                <div className="title">Додати</div>
                            </div>
                        </div>

                        <div className="content-item">
                            <div className="group-title">
                                <div className="title">Показати всі</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text red">Особові справи</div>
                    </div>

                    <div className="content">
                        <div className="content-item">
                            <div className="group-title">
                                <div className="title">Знайти користувача за данними</div>
                            </div>
                        </div>

                        <div className="content-item">
                            <div className="group-title">
                                <div className="title">Показати усіх користувачів</div>
                            </div>
                        </div>
                    </div>
                </div>
                
            </div>

            <div className="additional-menu individual">
                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text green">Знайти студента</div>
                    </div>

                    <div className="content">
                        <div className="content-item" onClick={openFindUserIndividualLessons}>
                            <div className="group-title">

                                <div className="title">Пошук</div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text blue">Наші викладачі</div>
                    </div>

                    <div className="content">
                        <div className="content-item" onClick={openAllOurTeachersIndividualLessons}>
                            <div className="group-title">
                                <div className="title">Показати</div>
                            </div>
                            
                        </div>
                    </div>
                </div>

                <div className="add-menu-item">
                    <div className="title">
                        <div className="title-text red">Усі наші студенти</div>
                    </div>

                    <div className="content">
                        <div className="content-item" onClick={openAllOurStudentsIndividualLessons}>
                            <div className="group-title">
                                <div className="title">Показати</div>
                            </div>
                            
                        </div>
                    </div>
                </div>
                
            </div>
        </>
    )
}