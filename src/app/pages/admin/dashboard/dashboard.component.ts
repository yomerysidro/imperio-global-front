import { Component, OnInit } from '@angular/core';
import { ApiService, FreeActivationProgress } from '@shared/services/api.service';
import { UserModel } from '@shared/services/models/user.interface';
import { getProfileName } from '@shared/utilities/functions';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
})

export class DashboardComponent implements OnInit {

    userModel!: UserModel;
    freeActivation?: FreeActivationProgress;
    activationProgressError = false;

    profileName: string = getProfileName();

    constructor(
        private apiService: ApiService
    ) { }

    ngOnInit(): void {
        this.getUserCurrent();
    }

    getUserCurrent(): void {
        this.apiService.getAuthenticationUser().subscribe(
            (response) => {
                this.userModel = response.data;
            }
        );
        this.apiService.getFreeActivationProgress().subscribe({
            next: response => {
                this.freeActivation = response.data;
                this.activationProgressError = false;
            },
            error: () => this.activationProgressError = true,
        });
    }

    activationPercent(): number {
        if (!this.freeActivation?.required_directs) return 0;
        return Math.min(100, this.freeActivation.qualified_directs * 100 / this.freeActivation.required_directs);
    }
}
