const clubPackets = {
    "Разове заняття": {
        name: "Разове заняття",
        price: 300,
        count: 1
    },
    "Шпрах клуб": {
        name: "Шпрах Клуб",
        price: 1400,
        count: 5
    },
    "Шпрах клуб плюс": {
        name: "Шпрах Клуб Плюс",
        price: 2800,
        count: 5
    }
} as {
    [key: string]: {
        name: string;
        price: number;
        count: number;
    };
};

export default clubPackets;