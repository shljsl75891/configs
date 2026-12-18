return {
	{
		"folke/snacks.nvim",
		lazy = false,
		priority = 800,
		opts = {
			bigfile = { enabled = true, notify = false, size = 800 * 1024 },
			image = {
				enabled = true,
				convert = {
					-- Ubuntu AppArmor blocks the Chromium sandbox, so mmdc needs a puppeteer config.
					mermaid = function()
						local theme = vim.o.background == "light" and "neutral" or "dark"
						return {
							"-p", vim.fn.expand("~/.config/mmdc-puppeteer.json"),
							"-i", "{src}", "-o", "{file}", "-b", "transparent", "-t", theme, "-s", "{scale}",
						}
					end,
				},
			},
			rename = { enabled = true },
			quickfile = { enabled = true },
			indent = {
				indent = { enabled = false },
				scope = { enabled = true, char = "┊", hl = "SnacksIndentScope" },
				animate = { enabled = false },
			},
			picker = {
				sources = {
					spelling = { layout = { preset = "select" } },
				},
				prompt = " ",
				on_change = function(picker, item)
					if item and item.file and picker.preview.title ~= item.file then
						vim.schedule(function()
							picker.preview.title = item.file
							picker:update_titles()
						end)
					end
				end,
				layouts = {
					select = {
						layout = {
							backdrop = false,
							width = 0.5,
							min_width = 80,
							max_width = 100,
							height = 0.4,
							min_height = 2,
							box = "vertical",
							border = "bottom",
							title = "",
							{ win = "input", height = 1, border = vim.o.winborder },
							{ win = "list", border = "none" },
							{
								win = "preview",
								title = "{preview}",
								height = 0.4,
								border = "none",
							},
						},
					},
					ivy = {
						layout = {
							box = "vertical",
							backdrop = false,
							row = -1,
							width = 0,
							height = 0.45,
							border = "bottom",
							title = "{live} {flags}",
							{ win = "input", height = 1, border = vim.o.winborder },
							{
								box = "horizontal",
								{ win = "list", border = "none" },
								{
									win = "preview",
									title = "{preview}",
									width = 0.6,
									border = "top",
									title_pos = "left",
								},
							},
						},
					},
				},
				layout = { preset = "ivy" },
				matcher = { frecency = true, cwd_bonus = true },
				win = {
					input = {
						keys = {
							["<ESC>"] = { "close", mode = { "i", "n" } },
							["<C-q>"] = { "qflist", mode = { "i", "n" } },
							["<C-x>"] = { "bufdelete", mode = { "i", "n" } },
							["<C-l>"] = { "loclist", mode = { "i", "n" } },
							["<C-j>"] = { "history_forward", mode = { "i", "n" } },
							["<C-k>"] = { "history_back", mode = { "i", "n" } },
							["<C-d>"] = { "preview_scroll_down", mode = { "i", "n" } },
							["<C-u>"] = { "preview_scroll_up", mode = { "i", "n" } },
						},
					},
				},
				formatters = {
					file = { filename_first = true, truncate = "left" },
					selected = { show_always = true, unselected = false },
				},
			},
		},
		keys = {
			{
				"<leader>ff",
				function()
					local git_dir = vim.fn.finddir(".git", vim.fn.getcwd() .. ";")
					if git_dir ~= "" then
						require("snacks").picker.git_files()
					else
						require("snacks").picker.files()
					end
				end,
				desc = "[F]ind Project [F]iles",
			},
			{
				"<leader>if",
				function()
					local pattern = vim.fn.input("File Pattern > ")
					if pattern ~= "" then
						require("snacks").picker.files({
							cmd = "fd",
							search = pattern,
							args = { "-p" },
							hidden = true,
							ignored = true,
						})
					end
				end,
				desc = "Find [I]gnored [F]iles",
			},
			{
				"<leader>fc",
				function()
					local dir = vim.fn.expand("%:p:h")
					local git_dir = vim.fn.finddir(".git", dir .. ";")
					if git_dir ~= "" then
						local git_root = vim.fn.fnamemodify(git_dir, ":h")
						require("snacks").picker.git_files({ cwd = git_root })
					else
						require("snacks").picker.files({ cwd = dir })
					end
				end,
				desc = "[F]ind files in [C]urrent buffer git worktree or directory",
			},
			{
				"<leader>fb",
				function()
					require("snacks").picker.buffers()
				end,
				desc = "[F]ind Snacks [B]uffers",
			},
			{
				"<leader>fm",
				function()
					require("snacks").picker.pickers()
				end,
				desc = "[F]ind Snacks [B]uiltins",
			},
			{
				"<leader>lg",
				function()
					require("snacks").picker.grep()
				end,
				desc = "[L]ive [G]rep Project-wide",
			},
			{
				"<leader>ht",
				function()
					require("snacks").picker.help({
						actions = {
							confirm = function(_, item)
								if item then
									vim.cmd("vsplit | help " .. item.tag)
								end
							end,
						},
					})
				end,
				desc = "Find [H]elp [T]ags",
			},
			{
				"<leader>np",
				function()
					require("snacks").picker.files({
						cwd = vim.fs.joinpath(vim.fn.stdpath("data"), "lazy"),
					})
				end,
				desc = "Find [N]eovim [P]lugins",
			},
			{
				"<leader>fs",
				function()
					local input = vim.fn.input("Grep string  [file_pattern] > ")
					if input ~= "" then
						local search, glob = input:match("^(.-)  (.+)$")
						if search then
							require("snacks").picker.grep({
								search = search,
								glob = glob,
								live = false,
							})
						else
							require("snacks").picker.grep({ search = input, live = false })
						end
					end
				end,
				desc = "[F]ind [S]pecific [S]tring",
			},
			{
				"<leader>/",
				function()
					require("snacks").picker.lines({
						layout = { preset = "select" },
					})
				end,
				desc = "[/] Fuzzily search in current buffer",
			},
		},
	},
}
