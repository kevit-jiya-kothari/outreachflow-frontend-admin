import { Component, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';

type WorkspaceRole = 'editor' | 'viewer';

@Component({
  selector: 'app-add-user',
  imports: [ReactiveFormsModule],
  templateUrl: './add-user.html',
  styleUrl: './add-user.css',
})
export class AddUser implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);

  private errorMessageTimeout?: ReturnType<typeof setTimeout>;
  private validationMessageTimeout?: ReturnType<typeof setTimeout>;
  private readonly cdr = inject(ChangeDetectorRef);

  workspaceId: string = this.route.snapshot.queryParamMap.get('workspaceId') ?? '';
  isSubmitting: boolean = false;
  errorMessage: string = '';
  successMessage: string = '';
  showValidationMessages = false;

  userForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['viewer' as WorkspaceRole, Validators.required],
  });

  ngOnDestroy(): void {
    this.clearErrorMessageTimeout();
    this.clearValidationMessageTimeout();
  }

  private clearErrorMessageTimeout(): void {
    if (this.errorMessageTimeout) {
      clearTimeout(this.errorMessageTimeout);
      this.errorMessageTimeout = undefined;
    }
  }

  private clearValidationMessageTimeout(): void {
    if (this.validationMessageTimeout) {
      clearTimeout(this.validationMessageTimeout);
      this.validationMessageTimeout = undefined;
    }
  }

  private showErrorMessage(message: string): void {
    this.clearErrorMessageTimeout();
    this.errorMessage = message;

    this.errorMessageTimeout = setTimeout(() => {
      this.errorMessage = '';
      this.errorMessageTimeout = undefined;
    }, 3000);
  }

  private showValidationErrorsTemporarily(): void {
    this.clearValidationMessageTimeout();
    this.showValidationMessages = true;
    this.cdr.detectChanges();

    this.validationMessageTimeout = setTimeout(() => {
      this.showValidationMessages = false;
      this.validationMessageTimeout = undefined;
      this.cdr.detectChanges();
    }, 3000);
  }

  addUser(): void {
    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      this.showValidationErrorsTemporarily();
      return;
    }

    if (!this.workspaceId) {
      this.showErrorMessage('Workspace not selected.');
      return;
    }

    this.isSubmitting = true;
    this.clearErrorMessageTimeout();
    this.errorMessage = '';
    this.successMessage = '';

    const userData = this.userForm.getRawValue();

    this.apiService.post<unknown>(`api/workspace-members/${this.workspaceId}`, userData).subscribe({
      next: () => {
        this.successMessage = 'User added successfully.';
        this.isSubmitting = false;

        setTimeout(() => {
          this.router.navigate(['/admin/workspace-users']);
        }, 1000);
      },
      error: (error) => {
        this.showErrorMessage(error.error?.message || 'Failed to add user. Please try again.');
        this.isSubmitting = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/admin/workspace-users']);
  }
}
