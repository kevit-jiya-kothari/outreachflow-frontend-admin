import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from '../app/admin.config';
import { App } from '../app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
