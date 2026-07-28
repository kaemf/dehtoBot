export default function Role(data: string): string{
    const Roles = {
        "Студент": 'student',
        "Викладач": 'teacher',
        "Адмін": 'admin',
        "Гість": 'guest',
        "Розробник": 'developer'
    } as {[key: string]: string};
    
    return Roles[data];
}

export function ConvertRole(data: string): string | false{
    if (!data) return false;

    const Roles = {
        "student": 'Студент',
        "teacher": 'Викладач',
        "admin": 'Адмін',
        "guest": 'Гість',
        "developer": 'Розробник'
    } as {[key: string]: string};
    
    return Roles[data.toLowerCase()];
}