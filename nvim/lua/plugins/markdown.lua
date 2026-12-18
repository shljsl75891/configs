return {
	{
		"MeanderingProgrammer/render-markdown.nvim",
		ft = { "markdown" },
		dependencies = {
			"nvim-treesitter/nvim-treesitter",
			"nvim-mini/mini.icons",
		},
		keys = {
			{
				"<leader>mr",
				"<cmd>RenderMarkdown buf_toggle<cr>",
				ft = "markdown",
				desc = "Toggle [R]ender markdown",
			},
		},
		---@module 'render-markdown'
		---@type render.md.UserConfig
		opts = {
			anti_conceal = { enabled = false },
			-- Let snacks.image find mermaid fences and draw them
			code = { disable = { "mermaid" } },
		},
	},
	{
		"sotte/presenting.nvim",
		cmd = "Presenting",
		keys = {
			{
				"<leader>mp",
				function()
					local presenting = require("presenting")
					presenting.config.options.width = math.floor(vim.o.columns * 0.75)
					presenting.toggle()
				end,
				ft = "markdown",
				desc = "Start [P]resentation",
			},
		},
		opts = {},
	},
	{
		"iamcco/markdown-preview.nvim",
		ft = { "markdown" },
		build = ":call mkdp#util#install()",
		init = function()
			vim.g.mkdp_auto_start = 0
			vim.g.mkdp_filetypes = { "markdown" }
			vim.g.mkdp_refresh_slow = 1
		end,
		dependencies = {
			{
				"dfendr/clipboard-image.nvim",
				ft = { "markdown" },
				keys = {
					{
						"<leader>p",
						"<cmd>PasteImg<cr>",
						desc = "[P]aste image from clipboard",
					},
				},
				opts = { default = { img_dir = "assets", img_dir_txt = "/assets" } },
			},
		},
	},
}
