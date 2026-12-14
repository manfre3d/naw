import { Component, ChangeDetectionStrategy } from '@angular/core';
import { SiteControlsComponent } from '../site-controls/site-controls.component';

// Brand and site controls, on the band. The topics are the stage's.
@Component({
  selector: 'app-header',
  standalone: true,
  imports: [SiteControlsComponent],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './header.component.scss',
})
export class HeaderComponent {}
