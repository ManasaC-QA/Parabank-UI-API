export function randomString(prefix: string = ''): string {
    return `${prefix}_${Math.random().toString(36).substring(2, 10)}`;
}

export function currencyToNumber(currency: string): number {
    return parseFloat(currency.replace(/[^0-9.-]+/g, ''));
}
