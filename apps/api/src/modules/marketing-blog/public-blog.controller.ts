import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PublicBlogLocaleQueryDto } from './dto/marketing-blog.dto';
import { MarketingBlogService } from './marketing-blog.service';

@ApiTags('public-marketing')
@Controller({ path: 'public/blog-posts', version: '1' })
export class PublicBlogController {
  constructor(private readonly blog: MarketingBlogService) {}

  @Get()
  @ApiOperation({ summary: 'List published marketing blog posts' })
  list(@Query() query: PublicBlogLocaleQueryDto) {
    return this.blog.listPublic(query.locale === 'bn' ? 'bn' : 'en');
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get one published marketing blog post' })
  getOne(@Param('slug') slug: string, @Query() query: PublicBlogLocaleQueryDto) {
    return this.blog.getPublicBySlug(slug, query.locale === 'bn' ? 'bn' : 'en');
  }
}
