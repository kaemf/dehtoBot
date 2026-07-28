export interface UserInterface {
    _id: string;
    available: string | undefined;
    id: number;
    name: string;
    number: string;
    username: string;
    role: string;
    count: number | undefined;
    email: string | undefined;
    haveTrialLessonClub: string | undefined;
    registered_students: any[] | undefined;
    set_detasks: any[] | undefined;
    detask: any;
    individual_count: number | undefined;
    individual_lessons: any[] | undefined;
    set_individual_lessons: any[] | undefined;
    system_role: string | undefined;
    teachers: number | undefined;
    recordClubs: any[] | undefined;
    miro_link: string | undefined;
    trial_students: any[] | undefined;
    trial: any;
}