export interface Color {
    hex: string;
    rgb: string;
    hsl: string;
}

export interface ColorHistoryItem {
    color: Color;
    timestamp: number;
}
