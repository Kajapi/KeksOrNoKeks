require 'yaml'
Dir.chdir(File.expand_path('..', __dir__))
target = 'docs/referenz.md'
rows = []
keys = []
Dir['*/compose.yaml'].sort.each do |path|
  config = YAML.safe_load(File.read(path))
  keys.concat(File.read(path).scan(/\$\{(\w+)/).flatten)
  config.fetch('services').each do |name, service|
    source = service['image'] || "Build aus #{service.fetch('build')}"
    ports = service.fetch('ports', []).join(', ')
    rows << "| [#{name}](../#{path}) | `#{source}` | #{ports.empty? ? 'intern' : ports} |"
  end
end
routes = YAML.safe_load(File.read('traefik/dynamic/routes.yaml')).fetch('http')
# Keine öffentliche Demo-Route darf die Anmeldung umgehen.
%w[website inspect localCheck].each do |name|
  router = routes.fetch('routers').fetch(name)
  abort "HTTPS oder Anmeldung fehlt bei #{name}" unless router['tls'] &&
    router['entryPoints'] == ['websecure'] && router.fetch('middlewares').include?('demoAuth')
end
auth = routes.fetch('middlewares').fetch('demoAuth').fetch('basicAuth')
abort 'Passwortschutz prüfen' unless auth['usersFile'] == '/run/secrets/demo.htpasswd' && auth['removeHeader'] == true
limit = routes.fetch('middlewares').fetch('limit').fetch('rateLimit')
local_limit = routes.fetch('middlewares').fetch('pageLimit').fetch('rateLimit')
size = routes['middlewares']['small'].fetch('buffering').fetch('maxRequestBodyBytes')
body = <<~MD
  # Technische Referenz

  [Projektübersicht](../README.md) · [Installation](installation.md)

  Automatisch erstellt mit `ruby scripts/docs.rb`. Änderungen bitte in den Quelldateien vornehmen.

  ## Dienste

  | Dienst | Image oder lokaler Build | Veröffentlichte Ports (Host → Container) |
  | --- | --- | --- |
  #{rows.join("\n")}

  ## Einstellungen

  Die Compose-Projekte verwenden folgende Variablen aus der lokalen `.env`.

  #{keys.uniq.sort.map { |key| "- `#{key}`" }.join("\n")}

  ## Passwortgeschützte Webhooks

  Für die Website und `POST /webhook/keks-v01` gilt pro IP ein Mittel von #{local_limit.fetch('average')} Anfragen pro #{local_limit.fetch('period')} mit einer Spitze von #{local_limit.fetch('burst')} Anfragen.

  Die [Traefik-Regeln](../traefik/dynamic/routes.yaml) erlauben für `POST /webhook/keks` pro IP durchschnittlich #{limit.fetch('average')} Anfragen pro #{limit.fetch('period')} mit einer kurzfristigen Spitze von #{limit.fetch('burst')} Anfragen. Der Anfrageinhalt darf höchstens #{size} Byte umfassen.
MD
if ARGV == ['--check']
  abort 'Referenz veraltet. Bitte ruby scripts/docs.rb ausführen.' unless File.exist?(target) && File.read(target) == body
else
  File.write(target, body)
end
require 'erb'
require 'cgi'
# Die Roadmap verwendet Überschriften und je zwei Absätze pro Meilenstein.
intro = nil
groups = []
File.read('docs/roadmap.md').strip.split(/\n\n+/).each do |block|
  case block
  when /^# / then next
  when /^## / then groups << [CGI.escapeHTML(block[3..]), []]
  when /^### / then groups.last.last << [CGI.escapeHTML(block[4..])]
  else
    if groups.empty?
      intro = CGI.escapeHTML(block)
    else
      groups.last.last.last << CGI.escapeHTML(block)
    end
  end
end
abort 'Roadmap benötigt Einleitung, Statusgruppen und zwei Absätze je Eintrag.' unless
  intro && !groups.empty? && groups.all? { |_, items| !items.empty? && items.all? { |item| item.size == 3 } }
html = ERB.new(File.read('website/template.html')).result(binding)
page = 'website/index.html'
if ARGV == ['--check']
  abort 'Roadmap veraltet. Bitte ruby scripts/docs.rb ausführen.' unless File.exist?(page) && File.read(page) == html
else
  File.write(page, html)
end

Dir['**/*.md'].each do |file|
  File.read(file).scan(/\]\(([^)#\s]+)/).flatten.each do |link|
    next if link.match?(%r{^https?://})
    abort "Defekter Link in #{file} → #{link}" unless File.exist?(File.join(File.dirname(file), link))
  end
end
