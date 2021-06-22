/**
 * MIT License
 *
 * Copyright (c) 2020-present, Elastic NV
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 *
 */

/**
 * Force ANSI color codes so the reporter's terminal styling can be asserted.
 * Must be set before importing any module that renders colored output.
 */
process.env.FORCE_COLOR = '1';
delete process.env.NO_COLOR;

import fs from 'fs';
import { step, journey } from '../../src/core';
import Runner from '../../src/core/runner';
import BaseReporter from '../../src/reporters/base';
import * as helpers from '../../src/helpers';
import { StatusValue } from '../../src/common_types';

describe('base reporter colors', () => {
  let dest: string;
  let runner: Runner;
  const j1 = journey('j1', () => {});

  beforeEach(() => {
    runner = new Runner();
    dest = helpers.generateTempPath();
    jest.spyOn(helpers, 'now').mockImplementation(() => 0);
  });

  afterEach(() => {
    fs.unlinkSync(dest);
  });

  const renderSteps = async (statuses: StatusValue[]) => {
    const reporter = new BaseReporter(runner, {
      fd: fs.openSync(dest, 'w'),
    });
    const stream = reporter.stream;
    runner.emit('start', { numJourneys: 1 });
    runner.emit('journey:start', {
      journey: j1,
      params: { environment: 'testing' },
      timestamp: 1600300800000000,
    });
    statuses.forEach((status, i) => {
      runner.emit('step:end', {
        journey: j1,
        status,
        step: step('s' + (i + 1), () => {}),
        url: 'dummy',
        start: 0,
        end: 1,
      });
    });
    runner.emit('end', 'done');
    stream.end();
    await new Promise(resolve => stream.once('finish', resolve));
    const fd = fs.openSync(dest, 'r');
    const buffer = fs.readFileSync(fd);
    return buffer.toString();
  };

  it('renders succeeded steps in green and failed steps in red', async () => {
    const output = await renderSteps(['succeeded', 'failed']);
    /**
     * Success must be rendered in the green ANSI color (32) and failure
     * in the red ANSI color (31), so the status is unambiguous at a glance.
     */
    expect(output).toContain('\u001b[32m✓\u001b[39m');
    expect(output).toContain('\u001b[31m✖\u001b[39m');
    expect(output).not.toContain('\u001b[31m✓\u001b[39m');
    expect(output).not.toContain('\u001b[32m✖\u001b[39m');
  });
});
