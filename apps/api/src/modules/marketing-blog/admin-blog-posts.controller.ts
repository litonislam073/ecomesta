import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AccessTokenGuard } from '../auth/guards/access-token.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types/auth.types';
import {
  ListAdminBlogPostsQueryDto,
  UpdateMarketingBlogPostDto,
  UpsertMarketingBlogPostDto,
} from './dto/marketing-blog.dto';
import { MarketingBlogService } from './marketing-blog.service';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, RolesGuard)
@Roles('SUPER_ADMIN')
@Controller({ path: 'admin/blog-posts', version: '1' })
export class AdminBlogPostsController {
  constructor(private readonly blog: MarketingBlogService) {}

  @Get()
  @ApiOperation({ summary: 'List marketing blog posts' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListAdminBlogPostsQueryDto) {
    return this.blog.listAdmin(user.userId, query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a draft marketing blog post' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpsertMarketingBlogPostDto,
    @Req() req: Request,
  ) {
    return this.blog.create(user.userId, dto, req);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a marketing blog post' })
  getOne(@CurrentUser() user: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.blog.getAdmin(user.userId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a marketing blog post (clears Bangla cache)' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMarketingBlogPostDto,
    @Req() req: Request,
  ) {
    return this.blog.update(user.userId, id, dto, req);
  }

  @Post(':id/publish')
  @ApiOperation({ summary: 'Publish a marketing blog post' })
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.blog.publish(user.userId, id, req);
  }

  @Post(':id/unpublish')
  @ApiOperation({ summary: 'Unpublish a marketing blog post' })
  unpublish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    return this.blog.unpublish(user.userId, id, req);
  }
}
