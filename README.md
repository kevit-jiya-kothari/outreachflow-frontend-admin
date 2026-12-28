# OutreachFlow – Admin Frontend

## Description

OutreachFlow Admin Frontend is the administrative application of OutreachFlow, a multi-tenant outreach management platform.

It provides administrators with a centralized interface to manage workspaces, workspace users, and platform-level activities.

The application allows the super administrator to create and manage workspaces, assign users to workspaces, manage user roles, and monitor workspace information. It provides secure authentication and administrative access through a dedicated admin portal.

## Installation

### Prerequisites

Make sure the following tools are installed:

- Node.js
- npm
- Angular CLI

### Steps

**1. Clone the repository**

    git clone <repository-url>

**2. Navigate to the project directory**

    cd outreachflow-frontend-admin

**3. Install dependencies**

    npm install

**4. Configure the backend API URL**

Configure the backend API URL in the environment configuration:

    apiUrl: 'http://localhost:3000/api'

## Usage

### Start the Development Server

Run the following command:

    npm start

The application will be available at:

    http://localhost:4200

### Build the Application

To build the application for production, run:

    npm run build

### Run in Watch Mode

To build the application whenever changes are detected, run:

    npm run watch

### Key Functionalities

- **Admin Authentication:** Secure login for super administrators.
- **Dashboard:** Access administrative information and platform-level activities.
- **Workspace Management:** Create, view, and manage workspaces.
- **User Management:** Create workspace users and manage their account information.
- **Role Management:** Assign and update workspace user roles.
- **Workspace Access:** Access and manage workspace-related information.
- **Account Management:** Manage administrator account details and password security.

## Contributing

Contributions are welcome.

To contribute to this project:

1. Create or switch to a feature branch.
2. Make the required changes.
3. Test your changes to ensure everything works correctly.
4. Commit your changes with a meaningful commit message.
5. Push your branch to the remote repository.
6. Create a Pull Request for review.
