export class Logger {
  private static getPrefix (level: string): string {
    return `[${level}] ${new Date().toISOString()}`;
  }

  static info (message: any, ...args: any[]): void {
    console.log(`${Logger.getPrefix('INFO')} -`, message, ...args);
  }

  static error (message: any, ...args: any[]): void {
    console.error(`${Logger.getPrefix('ERROR')} -`, message, ...args);
  }

  static warn (message: any, ...args: any[]): void {
    console.warn(`${Logger.getPrefix('WARN')} -`, message, ...args);
  }

  static success (message: any, ...args: any[]): void {
    console.log(`${Logger.getPrefix('SUCCESS')} -`, message, ...args);
  }
}
