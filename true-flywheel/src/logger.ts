import chalk from "chalk";

export const logger = {
  info: (message: string, ...args: unknown[]) => {
    console.log(chalk.blue("INFO"), chalk.gray(`[${timestamp()}]`), message, ...args);
  },

  success: (message: string, ...args: unknown[]) => {
    console.log(chalk.green("SUCCESS"), chalk.gray(`[${timestamp()}]`), message, ...args);
  },

  warn: (message: string, ...args: unknown[]) => {
    console.log(chalk.yellow("WARN"), chalk.gray(`[${timestamp()}]`), message, ...args);
  },

  error: (message: string, ...args: unknown[]) => {
    console.error(chalk.red("ERROR"), chalk.gray(`[${timestamp()}]`), message, ...args);
  },

  debug: (message: string, ...args: unknown[]) => {
    if (process.env.DEBUG === "true") {
      console.log(chalk.magenta("DEBUG"), chalk.gray(`[${timestamp()}]`), message, ...args);
    }
  },

  flywheel: (message: string) => {
    console.log(chalk.cyan.bold("FLYWHEEL"), chalk.gray(`[${timestamp()}]`), message);
  },

  divider: () => {
    console.log(chalk.gray("─".repeat(60)));
  },

  banner: () => {
    console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ████████╗██████╗ ██╗   ██╗███████╗                      ║
║   ╚══██╔══╝██╔══██╗██║   ██║██╔════╝                      ║
║      ██║   ██████╔╝██║   ██║█████╗                        ║
║      ██║   ██╔══██╗██║   ██║██╔══╝                        ║
║      ██║   ██║  ██║╚██████╔╝███████╗                      ║
║      ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝                      ║
║                                                           ║
║   ███████╗██╗  ██╗   ██╗██╗    ██╗██╗  ██╗███████╗███████╗██╗║
║   ██╔════╝██║  ╚██╗ ██╔╝██║    ██║██║  ██║██╔════╝██╔════╝██║║
║   █████╗  ██║   ╚████╔╝ ██║ █╗ ██║███████║█████╗  █████╗  ██║║
║   ██╔══╝  ██║    ╚██╔╝  ██║███╗██║██╔══██║██╔══╝  ██╔══╝  ██║║
║   ██║     ███████╗██║   ╚███╔███╔╝██║  ██║███████╗███████╗██║║
║   ╚═╝     ╚══════╝╚═╝    ╚══╝╚══╝ ╚═╝  ╚═╝╚══════╝╚══════╝╚═╝║
║                                                           ║
║   Automated Buyback Bot using Bags Creator Rewards        ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
    `));
  },
};

function timestamp(): string {
  return new Date().toISOString();
}
