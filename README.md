# TempMail Pro

A professional, high-performance temporary email service built with React, Vite, and Tailwind CSS.

## Features

- **Instant Email Generation**: Create a temporary email address in seconds.
- **Real-time Inbox**: Receive emails instantly with automatic updates.
- **Glass v2 UI**: Modern, glassmorphism-inspired design with dynamic backgrounds and spotlight effects.
- **History & Trash**: Manage multiple addresses and recover deleted ones.
- **Customizable Appearance**: Choose from multiple color palettes and dark/light modes.
- **Secure**: No personal information required.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS 4
- **Animations**: Motion (formerly Framer Motion)
- **Icons**: Lucide React
- **API**: [Mail.tm](https://mail.tm/)

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/tempmail-pro.git
   cd tempmail-pro
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example` and add your configuration.

4. Start the development server:
   ```bash
   npm run dev
   ```

### Deployment

To deploy to GitHub Pages:

1. Update the `base` path in `vite.config.ts` if necessary.
2. Run the deployment script:
   ```bash
   npm run deploy
   ```

## License

MIT License
