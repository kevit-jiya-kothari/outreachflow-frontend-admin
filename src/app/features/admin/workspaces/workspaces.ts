import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { ApiService } from '../../../core/services/api.service';
import { WorkspaceContextService } from '../../../core/services/workspace-context.service';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

interface Workspace {
  _id: string;
  name: string;
  slug: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: 'app-workspaces',
  imports: [DatePipe, ReactiveFormsModule],
  templateUrl: './workspaces.html',
  styleUrl: './workspaces.css',
})
export class Workspaces implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly workspaceContextService = inject(WorkspaceContextService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  private successTimeout?: ReturnType<typeof setTimeout>;
  private nameValidationTimeout?: ReturnType<typeof setTimeout>;

  workspaces: Workspace[] = [];

  isLoading = false;
  isCreating = false;
  isDeleting = false;

  errorMessage = '';
  successMessage = '';

  showNameValidationError = false;

  editingWorkspaceId: string | null = null;

  showDeleteModal = false;
  selectedWorkspaceForDelete: Workspace | null = null;

  showDetailsModal = false;
  selectedWorkspaceForDetails: Workspace | null = null;

  // PAGINATION
  currentPage = 1;
  pageSize = 5;
  pageSizeOptions = [5, 10, 25];

  workspaceForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    localStorage.removeItem('selectedWorkspaceId');
    this.loadWorkspaces();
  }

  ngOnDestroy(): void {
    if (this.successTimeout) {
      clearTimeout(this.successTimeout);
    }

    if (this.nameValidationTimeout) {
      clearTimeout(this.nameValidationTimeout);
    }
  }

  // PAGINATED WORKSPACES
  get paginatedWorkspaces(): Workspace[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.workspaces.slice(startIndex, startIndex + this.pageSize);
  }

  // TOTAL PAGES
  get totalPages(): number {
    return Math.ceil(this.workspaces.length / this.pageSize);
  }

  // PAGE NUMBERS
  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  // FIRST RECORD NUMBER
  get startRecord(): number {
    return this.workspaces.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  // LAST RECORD NUMBER
  get endRecord(): number {
    return Math.min(this.currentPage * this.pageSize, this.workspaces.length);
  }

  // CHANGE PAGE
  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
    this.cdr.markForCheck();
  }

  // CHANGE PAGE SIZE
  changePageSize(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.pageSize = Number(select.value);
    this.currentPage = 1;
    this.cdr.markForCheck();
  }

  // SHOW SUCCESS MESSAGE AND AUTO-DISMISS AFTER 3 SECONDS
  private showSuccess(message: string): void {
    if (this.successTimeout) {
      clearTimeout(this.successTimeout);
    }

    this.successMessage = message;
    this.cdr.markForCheck();

    this.successTimeout = setTimeout(() => {
      this.successMessage = '';
      this.cdr.markForCheck();
    }, 3000);
  }

  // CLEAR SUCCESS MESSAGE
  private clearSuccess(): void {
    if (this.successTimeout) {
      clearTimeout(this.successTimeout);
      this.successTimeout = undefined;
    }

    this.successMessage = '';
  }

  // SHOW NAME VALIDATION MESSAGE AND AUTO-DISMISS AFTER 3 SECONDS
  private showNameValidationMessage(): void {
    if (this.nameValidationTimeout) {
      clearTimeout(this.nameValidationTimeout);
    }

    this.showNameValidationError = true;
    this.cdr.markForCheck();

    this.nameValidationTimeout = setTimeout(() => {
      this.showNameValidationError = false;
      this.nameValidationTimeout = undefined;
      this.cdr.markForCheck();
    }, 3000);
  }

  // CLEAR NAME VALIDATION MESSAGE
  private clearNameValidationMessage(): void {
    if (this.nameValidationTimeout) {
      clearTimeout(this.nameValidationTimeout);
      this.nameValidationTimeout = undefined;
    }

    this.showNameValidationError = false;
  }

  // LOAD WORKSPACES
  loadWorkspaces(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.apiService.get<Workspace[]>('api/workspaces').subscribe({
      next: (response: Workspace[]) => {
        this.workspaces = response;
        this.currentPage = 1;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Failed to load workspaces.';
        this.isLoading = false;
        this.cdr.markForCheck();
      },
    });
  }

  // CREATE OR UPDATE WORKSPACE
  createWorkspace(): void {
    if (this.workspaceForm.invalid) {
      this.workspaceForm.markAllAsTouched();
      this.showNameValidationMessage();
      return;
    }

    this.clearNameValidationMessage();

    this.isCreating = true;
    this.errorMessage = '';
    this.clearSuccess();

    const workspaceData = this.workspaceForm.getRawValue();

    // UPDATE WORKSPACE
    if (this.editingWorkspaceId) {
      const workspaceId = this.editingWorkspaceId;

      this.apiService.patch<Workspace>(`api/workspaces/${workspaceId}`, workspaceData).subscribe({
        next: (response: Workspace) => {
          this.workspaces = this.workspaces.map((workspace) =>
            workspace._id === workspaceId ? response : workspace,
          );

          this.resetForm();
          this.showSuccess('Workspace updated successfully.');
        },
        error: (error) => {
          this.errorMessage = error?.error?.message || 'Failed to update workspace.';
          this.isCreating = false;
          this.cdr.markForCheck();
        },
      });

      return;
    }

    // CREATE WORKSPACE
    this.apiService.post<Workspace>('api/workspaces', workspaceData).subscribe({
      next: (response: Workspace) => {
        this.workspaces = [...this.workspaces, response];

        // Move to the page containing the newly created workspace.
        this.currentPage = this.totalPages;

        this.resetForm();
        this.showSuccess('Workspace created successfully.');
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to create workspace.';
        this.isCreating = false;
        this.cdr.markForCheck();
      },
    });
  }

  // OPEN EDIT MODE
  editWorkspace(workspace: Workspace): void {
    this.clearSuccess();
    this.clearNameValidationMessage();

    this.editingWorkspaceId = workspace._id;

    this.workspaceForm.patchValue({
      name: workspace.name,
    });

    this.errorMessage = '';
    this.cdr.markForCheck();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // CANCEL EDIT
  cancelEdit(): void {
    this.resetForm();
  }

  // RESET FORM
  private resetForm(): void {
    this.workspaceForm.reset();
    this.editingWorkspaceId = null;
    this.isCreating = false;
    this.clearNameValidationMessage();
    this.cdr.markForCheck();
  }

  // OPEN WORKSPACE DETAILS MODAL
  openDetails(workspace: Workspace): void {
    this.selectedWorkspaceForDetails = workspace;
    this.showDetailsModal = true;
  }

  // CLOSE WORKSPACE DETAILS MODAL
  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedWorkspaceForDetails = null;
  }

  // OPEN DELETE CONFIRMATION POPUP
  confirmDelete(workspace: Workspace): void {
    this.clearSuccess();

    this.selectedWorkspaceForDelete = workspace;
    this.showDeleteModal = true;
    this.errorMessage = '';
  }

  // CLOSE DELETE POPUP
  closeDeleteModal(): void {
    if (this.isDeleting) {
      return;
    }

    this.showDeleteModal = false;
    this.selectedWorkspaceForDelete = null;
  }

  // DELETE WORKSPACE
  deleteWorkspace(): void {
    if (!this.selectedWorkspaceForDelete) {
      return;
    }

    const workspaceId = this.selectedWorkspaceForDelete._id;

    this.isDeleting = true;
    this.errorMessage = '';
    this.clearSuccess();

    this.apiService.delete<{ message: string }>(`api/workspaces/${workspaceId}`).subscribe({
      next: () => {
        this.workspaces = this.workspaces.filter((workspace) => workspace._id !== workspaceId);

        // Keep the current page valid after deletion.
        if (this.currentPage > this.totalPages && this.totalPages > 0) {
          this.currentPage = this.totalPages;
        }

        if (this.workspaces.length === 0) {
          this.currentPage = 1;
        }

        if (this.editingWorkspaceId === workspaceId) {
          this.resetForm();
        }

        if (this.selectedWorkspaceForDetails?._id === workspaceId) {
          this.closeDetailsModal();
        }

        this.showDeleteModal = false;
        this.selectedWorkspaceForDelete = null;

        this.isDeleting = false;
        this.showSuccess('Workspace deleted successfully.');
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete workspace.';

        this.isDeleting = false;
        this.showDeleteModal = false;
        this.selectedWorkspaceForDelete = null;

        this.cdr.markForCheck();
      },
    });
  }

  // OPEN SELECTED WORKSPACE IN OUTREACHHUB
  openOutreachHub(workspaceId: string): void {
    this.workspaceContextService.setWorkspace(workspaceId, 'editor');
    this.router.navigate(['/outreach-flow/home']);
  }
}
