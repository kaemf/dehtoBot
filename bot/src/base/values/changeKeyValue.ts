export default function Key(data: string): string{
    const Keys = {
        "Тема": 'title',
        "Викладач": 'teacher',
        "Дата": 'date',
        "Час": 'time',
        "Місця": 'count',
        "Посилання": 'link',
        "Документація": 'documentation'
    } as {[key: string]: string};

    return Keys[data];
}