import {
  Component,
  OnInit,
  OnDestroy,
  HostListener,
  inject,
  ChangeDetectorRef,
  DestroyRef,
} from '@angular/core';

import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';
import { forkJoin, interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type WorkspaceRole = 'editor' | 'viewer';

interface Workspace {
  _id: string;
  name: string;
  slug: string;
}

interface WorkspaceMember {
  _id: string;
  workspaceId: Workspace;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  role: WorkspaceRole;
}

@Component({
  selector: 'app-workspace-users',
  imports: [],
  templateUrl: './workspace-users.html',
  styleUrl: './workspace-users.css',
})
export class WorkspaceUsers implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  private messageTimeout?: ReturnType<typeof setTimeout>;
  private isSilentRefreshRunning = false;

  workspaces: Workspace[] = [];
  members: WorkspaceMember[] = [];

  selectedWorkspaceId = '';

  isLoading = false;
  isUpdating = false;
  isDeleting = false;

  errorMessage = '';
  successMessage = '';

  currentUserId: string | null = this.authService.getUserId();

  currentPage = 1;
  pageSize = 5;
  pageSizeOptions = [5, 10, 25];

  showDetailsModal = false;
  selectedMemberForDetails: WorkspaceMember | null = null;

  showDeleteModal = false;
  selectedMemberForDelete: WorkspaceMember | null = null;

  ngOnInit(): void {
    this.loadWorkspaces();

    interval(5000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.refreshMembersSilently();
      });
  }

  ngOnDestroy(): void {
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
    }
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    this.refreshMembersSilently();
  }

  get canManageWorkspace(): boolean {
    return this.authService.isSuperAdmin();
  }

  get filteredMembers(): WorkspaceMember[] {
    if (!this.selectedWorkspaceId) {
      return this.members;
    }

    return this.members.filter((member) => member.workspaceId?._id === this.selectedWorkspaceId);
  }

  get paginatedMembers(): WorkspaceMember[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.filteredMembers.slice(startIndex, startIndex + this.pageSize);
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredMembers.length / this.pageSize));
  }

  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  get startRecord(): number {
    return this.filteredMembers.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get endRecord(): number {
    return Math.min(this.currentPage * this.pageSize, this.filteredMembers.length);
  }

  private showSuccess(message: string): void {
    this.clearMessages();

    this.successMessage = message;

    this.messageTimeout = setTimeout(() => {
      this.successMessage = '';
      this.messageTimeout = undefined;
      this.cdr.markForCheck();
    }, 3000);

    this.cdr.markForCheck();
  }

  private showError(message: string): void {
    this.clearMessages();

    this.errorMessage = message;

    this.messageTimeout = setTimeout(() => {
      this.errorMessage = '';
      this.messageTimeout = undefined;
      this.cdr.markForCheck();
    }, 3000);

    this.cdr.markForCheck();
  }

  private clearMessages(): void {
    if (this.messageTimeout) {
      clearTimeout(this.messageTimeout);
      this.messageTimeout = undefined;
    }

    this.errorMessage = '';
    this.successMessage = '';
  }

  private correctCurrentPage(): void {
    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }

    if (this.currentPage < 1) {
      this.currentPage = 1;
    }
  }

  loadWorkspaces(): void {
    this.isLoading = true;
    this.clearMessages();

    this.apiService.get<Workspace[]>('api/workspaces').subscribe({
      next: (response: Workspace[]) => {
        this.workspaces = response;

        if (this.workspaces.length === 0) {
          this.members = [];
          this.isLoading = false;
          this.cdr.markForCheck();
          return;
        }

        this.loadAllMembers();
      },
      error: () => {
        this.isLoading = false;
        this.showError('Failed to load workspaces.');
      },
    });
  }

  private loadAllMembers(): void {
    if (this.workspaces.length === 0) {
      this.members = [];
      this.isLoading = false;
      this.cdr.markForCheck();
      return;
    }

    this.isLoading = true;

    const requests = this.workspaces.map((workspace) =>
      this.apiService.get<WorkspaceMember[]>(`api/workspace-members/${workspace._id}`),
    );

    forkJoin(requests).subscribe({
      next: (responses: WorkspaceMember[][]) => {
        this.members = responses.flat();

        this.isLoading = false;
        this.correctCurrentPage();

        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.showError('Failed to load workspace users.');
      },
    });
  }

  private refreshMembersSilently(): void {
    if (
      this.isSilentRefreshRunning ||
      this.workspaces.length === 0 ||
      this.isLoading ||
      this.isUpdating ||
      this.isDeleting
    ) {
      return;
    }

    this.isSilentRefreshRunning = true;

    const requests = this.workspaces.map((workspace) =>
      this.apiService.get<WorkspaceMember[]>(`api/workspace-members/${workspace._id}`),
    );

    forkJoin(requests).subscribe({
      next: (responses: WorkspaceMember[][]) => {
        this.members = responses.flat();

        if (this.selectedMemberForDetails) {
          this.selectedMemberForDetails =
            this.members.find((member) => member._id === this.selectedMemberForDetails?._id) ??
            null;
        }

        if (this.selectedMemberForDelete) {
          this.selectedMemberForDelete =
            this.members.find((member) => member._id === this.selectedMemberForDelete?._id) ?? null;
        }

        this.correctCurrentPage();
        this.isSilentRefreshRunning = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isSilentRefreshRunning = false;
      },
    });
  }

  filterByWorkspace(workspaceId: string): void {
    this.selectedWorkspaceId = workspaceId;
    this.currentPage = 1;

    this.clearMessages();
    this.cdr.markForCheck();
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) {
      return;
    }

    this.currentPage = page;
    this.cdr.markForCheck();
  }

  changePageSize(event: Event): void {
    const select = event.target as HTMLSelectElement;

    this.pageSize = Number(select.value);
    this.currentPage = 1;

    this.cdr.markForCheck();
  }

  openAddUserPage(): void {
    if (!this.selectedWorkspaceId) {
      this.showError('Please select a workspace before adding a user.');
      return;
    }

    this.router.navigate(['/admin/add-user'], {
      queryParams: {
        workspaceId: this.selectedWorkspaceId,
      },
    });
  }

  openMemberDetails(member: WorkspaceMember): void {
    this.selectedMemberForDetails = member;
    this.showDetailsModal = true;
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedMemberForDetails = null;
  }

  updateMemberRole(member: WorkspaceMember, role: WorkspaceRole): void {
    if (!this.canManageWorkspace || this.isUpdating) {
      return;
    }

    if (member.userId?._id === this.currentUserId) {
      this.showError('You cannot change your own workspace role.');
      return;
    }

    if (member.role === role) {
      return;
    }

    const workspaceId = member.workspaceId._id;

    this.isUpdating = true;
    this.clearMessages();

    this.apiService
      .patch<WorkspaceMember>(`api/workspace-members/${workspaceId}/${member._id}`, { role })
      .subscribe({
        next: () => {
          member.role = role;

          this.isUpdating = false;
          this.showSuccess('Member role updated successfully.');
        },
        error: () => {
          this.isUpdating = false;
          this.showError('Failed to update member role.');
        },
      });
  }

  confirmRemoveMember(member: WorkspaceMember): void {
    if (!this.canManageWorkspace) {
      return;
    }

    if (member.userId?._id === this.currentUserId) {
      this.showError('You cannot remove yourself from a workspace.');
      return;
    }

    this.clearMessages();

    this.selectedMemberForDelete = member;
    this.showDeleteModal = true;
  }

  closeDeleteModal(): void {
    if (this.isDeleting) {
      return;
    }

    this.showDeleteModal = false;
    this.selectedMemberForDelete = null;
  }

  removeMember(): void {
    if (!this.selectedMemberForDelete || !this.canManageWorkspace || this.isDeleting) {
      return;
    }

    const member = this.selectedMemberForDelete;
    const workspaceId = member.workspaceId._id;

    this.isDeleting = true;
    this.clearMessages();

    this.apiService.delete<void>(`api/workspace-members/${workspaceId}/${member._id}`).subscribe({
      next: () => {
        this.members = this.members.filter((item) => item._id !== member._id);

        if (this.selectedMemberForDetails?._id === member._id) {
          this.closeDetailsModal();
        }

        this.showDeleteModal = false;
        this.selectedMemberForDelete = null;
        this.isDeleting = false;

        this.correctCurrentPage();

        this.showSuccess('Member removed successfully.');
      },
      error: () => {
        this.isDeleting = false;
        this.showDeleteModal = false;
        this.selectedMemberForDelete = null;

        this.showError('Failed to remove member.');
      },
    });
  }
}
