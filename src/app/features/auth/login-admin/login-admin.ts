import { Component, inject } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, catchError, finalize } from 'rxjs';
import { AuthService, LoginRequest } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login-admin',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login-admin.html',
  styleUrl: './login-admin.css',
})
export class LoginAdmin {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  errorMessage = '';
  isLoading = false;
  showPassword = false;

  loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.invalid || this.isLoading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const loginData: LoginRequest = this.loginForm.getRawValue();

    this.authService
      .login(loginData)
      .pipe(
        catchError((error: HttpErrorResponse) => {
          this.setError(error);
          return EMPTY;
        }),
        finalize(() => {
          this.isLoading = false;
        }),
      )
      .subscribe((response) => {
        if (!response.user.isSuperAdmin) {
          this.authService.logout();
          this.errorMessage =
            'This account does not have administrator access. Please use the OutreachFlow portal.';
          return;
        }

        this.router.navigate(['/admin/workspaces']);
      });
  }

  private setError(error: HttpErrorResponse): void {
    if (error.status === 401) {
      this.errorMessage = 'Invalid email address or password.';
    } else if (error.status === 403) {
      this.errorMessage = error.error?.message || 'Your account is not activated.';
    } else if (error.status === 0) {
      this.errorMessage = 'Unable to connect to the server. Please try again.';
    } else if (error.status >= 500) {
      this.errorMessage = 'Server error. Please try again later.';
    } else {
      this.errorMessage = error.error?.message || 'Unable to sign in. Please try again.';
    }
  }
}
