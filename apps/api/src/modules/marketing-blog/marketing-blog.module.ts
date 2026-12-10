import { Module } from '@nestjs/common';
import { AiSupportModule } from '../ai-support/ai-support.module';
import { AuthModule } from '../auth/auth.module';
import { AuditModule } from '../audit/audit.module';
import { AuthorizationModule } from '../authorization/authorization.module';
import { AdminBlogPostsController } from './admin-blog-posts.controller';
import { MarketingBlogService } from './marketing-blog.service';
import { PublicBlogController } from './public-blog.controller';

@Module({
  imports: [AuthModule, AuthorizationModule, AuditModule, AiSupportModule],
  controllers: [AdminBlogPostsController, PublicBlogController],
  providers: [MarketingBlogService],
  exports: [MarketingBlogService],
})
export class MarketingBlogModule {}
