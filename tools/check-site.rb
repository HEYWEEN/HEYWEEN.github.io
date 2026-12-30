# frozen_string_literal: true

# Run after a production build. A second build directory enables content comparison.
require 'fileutils'
require 'jekyll'
require 'json'
require 'nokogiri'
require 'pathname'
require 'uri'
require 'yaml'

abort "Usage: bundle exec ruby #{$PROGRAM_NAME} BUILD_DIR [BASELINE_DIR]" unless (1..2).cover?(ARGV.size)
site, baseline = ARGV.map { |dir| Pathname(dir).expand_path }
source = Pathname(__dir__).parent

def html(root, path)
  file = root.join(URI::DEFAULT_PARSER.unescape(path.delete_prefix('/')), 'index.html')
  abort "Missing page: #{file}" unless file.file?
  Nokogiri::HTML(file.read, nil, 'UTF-8')
end

def links(node)
  node.css('a[href]').map { |link| link['href'] }
end

def contains(node, strings, urls, label)
  abort "Missing section: #{label}" unless node
  text = node.text.gsub(/\s+/, ' ')
  strings.compact.each { |s| abort "#{label}: missing #{s}" unless text.include?(s) }
  missing = urls.compact - links(node)
  abort "#{label}: missing links #{missing.join(', ')}" unless missing.empty?
end

index = 'assets/data/posts.json'
catalog = JSON.parse(site.join(index).read)
posts = catalog.fetch('posts').to_h { |post| [post.fetch('url'), post] }
abort 'Duplicate or missing post URLs' unless posts.size == catalog.fetch('total') && posts.size == catalog['posts'].size
paths_index = site.join('assets/data/paths.json')
abort 'Random selection differs from index' unless JSON.parse(paths_index.read).sort == posts.keys.sort
base = html(site, '/').at_css('body')['data-baseurl'].to_s
articles = html(site, '/articles/')
rows = articles.css('#article-list a[data-categories]')
abort 'Article list differs from index' unless rows.map { |row| row['href'] }.sort == posts.keys.sort
rows.each do |row|
  post = posts.fetch(row['href'])
  abort "Wrong category: #{post['title']}" unless JSON.parse(row['data-categories']) == post['categories']
  contains(row, [post['title']], [], post['url'])
end

# macOS can silently merge these existing routes on a case-insensitive volume.
paths = %w[OVERVIEW overview].map { |slug| site.join('posts', slug, 'index.html') }
abort 'Build on a case-sensitive volume to preserve OVERVIEW and overview' unless paths.all?(&:file?) && !File.identical?(*paths)
posts.each do |url, post|
  path = url.delete_prefix(base)
  page = html(site, path)
  abort "Wrong title: #{url}" unless page.at_css('main h1')&.text&.strip == post['title']
  body = page.at_css('#article-content')
  abort "Missing body: #{url}" unless body
  next unless baseline

  old = html(baseline, path).at_css('#article-content')
  abort "Article changed: #{url}" unless old && body.text == old.text
end

counts = posts.values.flat_map { |post| post['categories'].uniq }.tally
indexed = catalog.fetch('categories').to_h { |category| category.values_at('name', 'count') }
abort 'Category counts differ from posts' unless counts == indexed
choices = articles.css('#category-filter option').map { |o| o['value'] }
abort 'Category filter differs from index' unless choices.sort == ['', *counts.keys].sort
%w[/ /categories/].each do |path|
  names = links(html(site, path)).filter_map do |href|
    next unless href.start_with?("#{base}/articles/?")
    URI.decode_www_form(href.split('?', 2).last).to_h['category']
  end
  abort "Missing category links on #{path}" unless (counts.keys - names).empty?
end

# Distinct course names may have the same historical Jekyll slug.
counts.keys.group_by { |name| Jekyll::Utils.slugify(name) }.each do |slug, names|
  archive = html(site, "/categories/#{slug}/")
  expected = posts.select { |_, post| post['categories'].intersect?(names) }
  abort "Incomplete archive: #{slug}" unless (expected.keys - links(archive)).empty?
end
(2..11).each do |number|
  redirect = html(site, "/page#{number}/").at_css('meta[http-equiv="refresh"]')
  abort "Broken redirect: page#{number}" unless redirect&.[]('content') == "0;url=#{base}/articles/"
end

about = html(site, '/about/')
profile = YAML.safe_load(source.join('_tabs/about.md').read.split(/^---$/, 3)[1]).fetch('profile')
contains(about, profile.values_at('name', 'english_name', 'role', 'institution'),
         ["mailto:#{profile['email']}", profile['github'], profile['scholar']], 'profile')
papers = YAML.safe_load_file(source.join('_data/publications.yml'))
papers.each do |paper|
  id = "publication-#{paper.fetch('id')}"
  entry = about.at_css("##{id}")&.ancestors('article')&.first
  authors = paper.fetch('authors').map { |a| a['name'] + (a['equal'] ? '*' : '') }.join(', ')
  highlights = paper.fetch('highlights').flat_map { |h| h.values_at('lead', 'text') }
  image = paper.fetch('image')
  contains(entry, paper.values_at('title', 'venue', 'role') + [authors] + highlights,
           paper.values_at('url', 'project_url', 'code_url'), id)
  abort "Missing figure link: #{image}" unless entry.at_css(%(a[href="#{base}#{image}"] img))
  abort "Missing full-size figure: #{image}" unless site.join(image.delete_prefix('/')).file?
end
if profile['show_collaborations']
  collaborations = YAML.safe_load_file(source.join('_data/collaborations.yml'))
else
  abort 'Hidden collaborations still rendered' if about.at_css('#research-collaborations, .collaborations, .collaboration-entry, a[href="#research-collaborations"]')
  collaborations = []
end
collaborations.each do |item|
  id = "collaboration-#{item.fetch('id')}"
  entry = about.at_css("##{id}")&.ancestors('article')&.first
  partners = item.fetch('organizations') + item.fetch('people')
  names = partners.flat_map { |partner| partner.values_at('name', 'affiliation', 'role') }
  contains(entry, names + item.values_at('period', 'affiliation', 'topic', 'progress'),
           partners.map { |partner| partner['url'] }, id)
end

if baseline
  removed = Dir.glob('**/*.html', base: baseline) - Dir.glob('**/*.html', base: site)
  abort "Removed pages: #{removed.join(', ')}" unless removed.empty?
  JSON.parse(baseline.join(index).read).fetch('posts').each do |post|
    abort "Index changed: #{post['url']}" unless posts[post['url']] == post
  end
  assets = 'assets/img/{favicons/head.png,cover-sunset.png,capybara-sprint.webp,loaders/*.webp,publications/*}'
  Dir.glob(assets, base: baseline).each do |path|
    abort "Original asset changed: #{path}" unless FileUtils.compare_file(baseline.join(path), site.join(path))
  end
  puts 'Baseline pages, post text, index entries and original images preserved.'
end

puts "OK: #{posts.size} posts, #{counts.size} categories, #{papers.size} publications, #{collaborations.size} collaborations."
