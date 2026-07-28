export function ConvertToPrice(packet: string){
    const packets = {
        'Разове заняття': 300,
        "Пакет занять (280uah)": 280,
        "Разове заняття (300uah)": 300,
        "Шпрах клуб": 280,
        "Шпрах клуб плюс": 280
    } as { [key: string]: number };

    return packets[packet] ?? 0;
}

export function ConvertToPacket(source: string){
    return source === 'РазовеЗаняття' ? (source ? 'Разове заняття' : 'Відсутній') : source;
}